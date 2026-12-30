import type { TFunction } from 'i18next';
import type { ClientBatch, ClientTask } from '../../ui/client-types.ts';
import { DataTable, type DataTableColumn } from '../data-table.tsx';
import { List } from '../list.tsx';
import routes from '../../utils/routes.ts';
import Logger from '../../common/logger.ts';
import { useTranslation } from 'react-i18next';
import PageTemplate from '../page-template.tsx';
import { useIsMounted } from '../../ui/hooks.ts';
import { useDateFormat } from '../locale-context.tsx';
import { handleApiError } from '../../ui/error-helper.ts';
import React, { Fragment, useEffect, useState } from 'react';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import BatchApiClient from '../../api-clients/batch-api-client.ts';
import { IconAlertTriangle, IconAlertCircle } from '../icons/icons.tsx';
import { BATCH_TYPE, CDN_RESOURCES_CONSOLIDATION_TYPE, type BatchType, type ValueOf } from '../../domain/constants.ts';

const MAX_ERROR_COUNT = 3;
const POLL_INTERVAL_IN_MS = 2000;
const POLL_ERROR_INTERVAL_IN_MS = 10000;
const logger = new Logger(import.meta.url);

export const STATUS = {
  pending: 'pending',
  success: 'success',
  warning: 'warning',
  error: 'error'
} as const;

type Status = ValueOf<typeof STATUS>;

const localizeStatus = (status: Status, t: TFunction) => {
  switch (status) {
    case STATUS.pending:
      return t('status_pending');
    case STATUS.success:
      return t('status_success');
    case STATUS.warning:
      return t('status_warning');
    case STATUS.error:
      return t('status_error');
    default:
      throw new Error(`Invalid status '${status}'`);
  }
};

// The page always gets the tasks and the progress
type BatchWithTasks = ClientBatch & { tasks: ClientTask[]; progress: number };
type TaskAttempt = ClientTask['attempts'][number];
type TaskItem = ClientTask & { status: Status; localizedStatus: string };

type BatchesProps = {
  initialState: { batch: BatchWithTasks };
};

function Batches({ initialState }: BatchesProps) {
  const isMounted = useIsMounted();
  const { formatDate } = useDateFormat();
  const { t } = useTranslation('batches');
  const batchApiClient = useSessionAwareApiClient(BatchApiClient);

  const [batch, setBatch] = useState(initialState.batch);
  const [overallBatchStatus, setOverallBatchStatus] = useState<Status | null>(null);
  const [taskErrorAndWarningTableItems, setTaskErrorAndWarningTableItems] = useState<TaskItem[]>([]);

  useEffect(() => {
    let errorCount = 0;
    let warningCount = 0;

    const taskItems: TaskItem[] = [];
    for (const task of batch.tasks) {
      if (task.processed && task.attempts[task.attempts.length - 1].errors.length) {
        taskItems.push({
          ...task,
          status: STATUS.error,
          localizedStatus: localizeStatus(STATUS.error, t)
        });
        errorCount += 1;
      } else if (task.processed && task.attempts.some(attempt => attempt.errors.length)) {
        taskItems.push({
          ...task,
          status: STATUS.warning,
          localizedStatus: localizeStatus(STATUS.warning, t)
        });
        warningCount += 1;
      }
    }

    setTaskErrorAndWarningTableItems(taskItems);

    let batchStatus: Status;
    if (batch.progress < 1) {
      batchStatus = STATUS.pending;
    } else if (errorCount) {
      batchStatus = STATUS.error;
    } else if (warningCount) {
      batchStatus = STATUS.warning;
    } else {
      batchStatus = STATUS.success;
    }

    setOverallBatchStatus(batchStatus);
  }, [batch, t]);

  useEffect(() => {
    let errorCount = 0;
    let nextTimeout: ReturnType<typeof setTimeout> | null = null;

    const getUpdate = async () => {
      if (batch.progress === 1) {
        return;
      }

      try {
        const updatedBatchDetails = await batchApiClient.getBatch(batch._id);
        setBatch(updatedBatchDetails.batch);
        nextTimeout = setTimeout(getUpdate, POLL_INTERVAL_IN_MS);
      } catch (error) {
        errorCount += 1;
        if (nextTimeout) {
          clearTimeout(nextTimeout);
          nextTimeout = null;
        }
        if (errorCount > MAX_ERROR_COUNT) {
          handleApiError({ error, logger, t });
        } else {
          nextTimeout = setTimeout(getUpdate, POLL_ERROR_INTERVAL_IN_MS);
        }
      }
    };

    nextTimeout = setTimeout(getUpdate, POLL_INTERVAL_IN_MS);

    return () => {
      if (nextTimeout) {
        clearTimeout(nextTimeout);
        nextTimeout = null;
      }
    };
  }, [t, batchApiClient, batch._id, batch.progress]);

  const renderBatchType = (batchType: BatchType) => {
    switch (batchType) {
      case BATCH_TYPE.documentValidation:
        return t('batchTypeDocumentValidation');
      case BATCH_TYPE.documentRegeneration:
        return t('batchTypeDocumentRegeneration');
      case BATCH_TYPE.cdnResourcesConsolidation:
        return t('batchTypeCdnResourcesConsolidation');
      default:
        throw new Error(`Invalid batch type '${batchType}'`);
    }
  };

  const renderBatchStatus = () => {
    if (!overallBatchStatus) {
      return null;
    }

    let statusClasses;
    let statusMessage;
    switch (overallBatchStatus) {
      case STATUS.pending:
        statusClasses = '';
        statusMessage =
          batch.progress % 1 !== 0
            ? t('progressMessage', { progress: batch.progress })
            : localizeStatus(STATUS.pending, t);
        break;
      case STATUS.warning:
        statusClasses = 'font-bold text-warning-dark';
        statusMessage = localizeStatus(STATUS.warning, t);
        break;
      case STATUS.error:
        statusClasses = 'font-bold text-destructive';
        statusMessage = localizeStatus(STATUS.error, t);
        break;
      case STATUS.success:
        statusClasses = 'font-bold text-success';
        statusMessage = localizeStatus(STATUS.success, t);
        break;
      default:
        throw new Error(`Invalid status '${overallBatchStatus}'`);
    }

    return <span className={statusClasses}>{statusMessage}</span>;
  };

  const renderDate = (date: string | null) => formatDate(date);

  const renderEntityId = (taskItem: TaskItem) => {
    const { taskParams } = taskItem;

    if (batch.batchType !== BATCH_TYPE.cdnResourcesConsolidation) {
      return (
        <a target="_blank" href={routes.getDocUrl({ id: taskParams.documentId })} rel="noreferrer noopener">
          {taskParams.documentId}
        </a>
      );
    }

    let url;
    switch (taskParams.type) {
      case CDN_RESOURCES_CONSOLIDATION_TYPE.document:
        url = routes.getDocUrl({ id: taskParams.entityId });
        break;
      case CDN_RESOURCES_CONSOLIDATION_TYPE.documentCategory:
        url = routes.getDocumentCategoryUrl({ id: taskParams.entityId });
        break;
      case CDN_RESOURCES_CONSOLIDATION_TYPE.room:
        url = null;
        break;
      case CDN_RESOURCES_CONSOLIDATION_TYPE.user:
        url = routes.getUserProfileUrl(taskParams.entityId);
        break;
      case CDN_RESOURCES_CONSOLIDATION_TYPE.setting:
        url = routes.getAdminUrl();
        break;
      default:
        throw new Error(`Invalid CDN resources consolidation type '${taskParams.type}`);
    }

    return url ? (
      <a target="_blank" href={url} rel="noreferrer noopener">
        {taskParams.entityId}
      </a>
    ) : (
      <span>{taskParams.entityId}</span>
    );
  };

  const renderEntityType = (taskItem: TaskItem) => {
    const { taskParams } = taskItem;

    if (batch.batchType !== BATCH_TYPE.cdnResourcesConsolidation) {
      return t('common:document');
    }

    switch (taskParams.type) {
      case CDN_RESOURCES_CONSOLIDATION_TYPE.document:
        return t('common:document');
      case CDN_RESOURCES_CONSOLIDATION_TYPE.documentCategory:
        return t('documentCategory');
      case CDN_RESOURCES_CONSOLIDATION_TYPE.room:
        return t('common:room');
      case CDN_RESOURCES_CONSOLIDATION_TYPE.user:
        return t('common:user');
      case CDN_RESOURCES_CONSOLIDATION_TYPE.setting:
        return t('common:setting');
      default:
        throw new Error(`Invalid CDN resources consolidation type '${taskParams.type}`);
    }
  };

  const renderTaskStatus = (taskItem: TaskItem) => {
    switch (taskItem.status) {
      case STATUS.warning:
        return (
          <span>
            <IconAlertTriangle /> {taskItem.localizedStatus}
          </span>
        );
      case STATUS.error:
        return (
          <span>
            <IconAlertCircle /> {taskItem.localizedStatus}
          </span>
        );
      default:
        throw new Error(`Invalid status '${taskItem.status}'`);
    }
  };

  const renderErrorCount = (attempt: TaskAttempt) => (
    <span>
      {attempt.errors?.length || 0} {t('errors')}
    </span>
  );

  const renderErrors = (attempt: TaskAttempt) => (
    <List
      dataSource={attempt.errors.map(error => JSON.stringify(error))}
      renderItem={error => <List.Item>{error}</List.Item>}
    />
  );

  const attemtpsTableColumns: DataTableColumn<TaskAttempt>[] = [
    {
      id: 'startedOn',
      header: t('startedOn'),
      cell: ({ row }) => renderDate(row.original.startedOn),
      meta: { width: '50px' }
    },
    {
      id: 'completedOn',
      header: t('completedOn'),
      cell: ({ row }) => renderDate(row.original.completedOn),
      meta: { width: '150px' }
    },
    {
      id: 'errorsCount',
      header: t('errorsCount'),
      cell: ({ row }) => renderErrorCount(row.original),
      meta: { width: '150px' }
    }
  ];

  const renderAttemptsSubTable = (task: TaskItem) => (
    <DataTable
      key={task._id}
      getRowId={attempt => `${task._id}_${attempt.startedOn}`}
      data={task.attempts}
      columns={attemtpsTableColumns}
      canExpandRow={attempt => !!attempt.errors?.length}
      renderExpandedRow={renderErrors}
    />
  );

  const taskTableColumns: DataTableColumn<TaskItem>[] = [
    { id: 'entityId', header: t('common:id'), cell: ({ row }) => renderEntityId(row.original) },
    { id: 'entityType', header: t('common:type'), cell: ({ row }) => renderEntityType(row.original) },
    { id: 'taskStatus', header: t('taskStatus'), cell: ({ row }) => renderTaskStatus(row.original) }
  ];

  const batchInfos = [
    <span key="batch-type">
      {t('batchType')}: {renderBatchType(batch.batchType)}
    </span>
  ];

  return (
    <PageTemplate>
      <div className="BatchesPage">
        <h1>{t('pageNames:batches')}</h1>
        <div className="mb-5">
          {batchInfos.map((info, index) => (
            <Fragment key={index.toString()}>
              {index !== 0 && <span> | </span>}
              {info}
            </Fragment>
          ))}
        </div>
        {!!isMounted.current && (
          <div className="mb-5">
            <div>
              {t('common:status')}: {renderBatchStatus()}
            </div>
            <div>
              {t('common:creationDate')}: {renderDate(batch.createdOn)}
            </div>
            <div>
              {t('completedOn')}: {renderDate(batch.completedOn)}
            </div>
            <div>
              {t('common:user')}: {batch.createdBy!.displayName}
            </div>
          </div>
        )}
        {!!batch.errors.length && (
          <List
            className="mb-5"
            size="small"
            header={t('batchErrors')}
            dataSource={batch.errors}
            renderItem={error => <List.Item>{JSON.stringify(error)}</List.Item>}
          />
        )}
        <h3>{t('taskErrorsAndWarnings')}</h3>
        {!!taskErrorAndWarningTableItems.length && (
          <DataTable
            getRowId={task => task._id}
            data={taskErrorAndWarningTableItems}
            columns={taskTableColumns}
            canExpandRow={task => !!task.attempts?.length}
            renderExpandedRow={renderAttemptsSubTable}
          />
        )}
        {!taskErrorAndWarningTableItems.length && <div>{t('noTaskErrorsOrWarnings')}</div>}
      </div>
    </PageTemplate>
  );
}

export default Batches;
