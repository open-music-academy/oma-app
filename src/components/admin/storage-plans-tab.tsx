import type { StoragePlan } from '../../ui/client-types.ts';
import { firstBy as by } from 'thenby';
import prettyBytes from 'pretty-bytes';
import Logger from '../../common/logger.ts';
import { DataTable, type DataTableColumn } from '../data-table.tsx';
import { toast } from 'sonner';
import { Button } from '../ui/button.tsx';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../locale-context.tsx';
import { IconPlus } from '../icons/icons.tsx';
import EditIcon from '../icons/general/edit-icon.tsx';
import SortingSelector, { type Sorting } from '../sorting-selector.tsx';
import StoragePlanModal from '../storage-plan-modal.tsx';
import DeleteIcon from '../icons/general/delete-icon.tsx';
import { handleApiError } from '../../ui/error-helper.ts';
import React, { useEffect, useMemo, useState } from 'react';
import { useSessionAwareApiClient } from '../../ui/api-helper.ts';
import { confirmStoragePlanDeletion } from '../confirmation-dialogs.tsx';
import StoragePlanApiClient from '../../api-clients/storage-plan-api-client.ts';
import ActionButton, { ACTION_BUTTON_INTENT, ActionButtonGroup } from '../action-button.tsx';

const logger = new Logger(import.meta.url);

type StoragePlanWithUserCount = StoragePlan & { assignedUserCount?: number };

function StoragePlansTab() {
  const { uiLocale } = useLocale();
  const { t } = useTranslation('storagePlansTab');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [storagePlans, setStoragePlans] = useState<StoragePlanWithUserCount[]>([]);
  const [editedStoragePlan, setEditedStoragePlan] = useState<StoragePlan | null>(null);
  const [storagePlanNamesInUse, setStoragePlanNamesInUse] = useState<string[]>([]);
  const [displayedStoragePlans, setDisplayedStoragePlans] = useState<StoragePlanWithUserCount[]>([]);
  const storagePlanApiClient = useSessionAwareApiClient(StoragePlanApiClient);
  const [isStoragePlanModalOpen, setIsStoragePlanModalOpen] = useState(false);
  const [sorting, setSorting] = useState<Sorting>({ value: 'name', direction: 'asc' });

  useEffect(() => {
    (async () => {
      try {
        setIsLoading(true);
        const currentStoragePlans = await storagePlanApiClient.getAllStoragePlans(true);
        setStoragePlans(currentStoragePlans);
      } catch (error) {
        handleApiError({ error, logger, t });
      } finally {
        setIsLoading(false);
      }
    })();
  }, [storagePlanApiClient, t]);

  const handleEditClick = (storagePlan: StoragePlanWithUserCount) => {
    const { _id, name, maxBytes } = storagePlan;
    setEditedStoragePlan({ _id, name, maxBytes });
    setStoragePlanNamesInUse(storagePlans.filter(plan => plan._id !== storagePlan._id).map(plan => plan.name));
    setIsStoragePlanModalOpen(true);
  };

  const handleNewStoragePlanClick = () => {
    setEditedStoragePlan(null);
    setStoragePlanNamesInUse(storagePlans.map(plan => plan.name));
    setIsStoragePlanModalOpen(true);
  };

  const handleDeleteClick = (storagePlan: StoragePlanWithUserCount) => {
    confirmStoragePlanDeletion(t, storagePlan, async () => {
      try {
        setIsSaving(true);
        await storagePlanApiClient.deleteStoragePlan(storagePlan._id);
        const currentStoragePlans = await storagePlanApiClient.getAllStoragePlans(true);
        setStoragePlans(currentStoragePlans);
      } catch (error) {
        handleApiError({ error, logger, t });
      } finally {
        setIsSaving(false);
      }
    });
  };

  const handleModalOk = async (storagePlan: StoragePlanWithUserCount) => {
    try {
      setIsSaving(true);

      if (storagePlan._id) {
        await storagePlanApiClient.updateStoragePlan({
          storagePlanId: storagePlan._id,
          name: storagePlan.name,
          maxBytes: storagePlan.maxBytes
        });
      } else {
        await storagePlanApiClient.createStoragePlan({
          name: storagePlan.name,
          maxBytes: storagePlan.maxBytes
        });
      }

      const currentStoragePlans = await storagePlanApiClient.getAllStoragePlans(true);
      setStoragePlans(currentStoragePlans);
      setEditedStoragePlan(null);
      setStoragePlanNamesInUse([]);
      setIsStoragePlanModalOpen(false);
      toast.success(t('common:changesSavedSuccessfully'));
    } catch (error) {
      handleApiError({ error, logger, t });
    } finally {
      setIsSaving(false);
    }
  };

  const handleModalCancel = () => {
    setEditedStoragePlan(null);
    setStoragePlanNamesInUse([]);
    setIsStoragePlanModalOpen(false);
  };

  const handleSortingChange = ({ value, direction }: Sorting) => setSorting({ value, direction });

  const renderMaxBytes = (maxBytes: number) => prettyBytes(maxBytes, { locale: uiLocale });

  const renderActions = (storagePlan: StoragePlanWithUserCount) => {
    return (
      <ActionButtonGroup>
        <ActionButton
          title={t('common:edit')}
          icon={<EditIcon />}
          intent={ACTION_BUTTON_INTENT.default}
          onClick={() => handleEditClick(storagePlan)}
        />
        {!storagePlan.assignedUserCount && (
          <ActionButton
            title={t('common:delete')}
            icon={<DeleteIcon />}
            intent={ACTION_BUTTON_INTENT.error}
            onClick={() => handleDeleteClick(storagePlan)}
          />
        )}
      </ActionButtonGroup>
    );
  };

  const sortingOptions = [
    { label: t('common:name'), appliedLabel: t('common:sortedByName'), value: 'name' },
    { label: t('common:capacity'), appliedLabel: t('common:sortedByCapacity'), value: 'capacity' },
    { label: t('assignedUserCount'), appliedLabel: t('sortedByAssignedUserCount'), value: 'assignedUserCount' }
  ];

  const sorters = useMemo(
    (): Record<string, (plans: StoragePlanWithUserCount[]) => StoragePlanWithUserCount[]> => ({
      name: documentsToSort =>
        documentsToSort.sort(by(doc => doc.name, { direction: sorting.direction, ignoreCase: true })),
      capacity: documentsToSort => documentsToSort.sort(by(doc => doc.maxBytes, sorting.direction)),
      assignedUserCount: documentsToSort => documentsToSort.sort(by(doc => doc.assignedUserCount, sorting.direction))
    }),
    [sorting.direction]
  );

  useEffect(() => {
    const newPlans = [...storagePlans];
    const sorter = sorters[sorting.value];
    const sortedPlans = sorter ? sorter(newPlans) : newPlans;
    setDisplayedStoragePlans(sortedPlans);
  }, [storagePlans, sorting, sorters]);

  const columns: DataTableColumn<StoragePlanWithUserCount>[] = [
    { id: 'name', accessorKey: 'name', header: t('common:name') },
    { id: 'maxBytes', header: t('common:capacity'), cell: ({ row }) => renderMaxBytes(row.original.maxBytes) },
    {
      id: 'assignedUserCount',
      accessorKey: 'assignedUserCount',
      header: t('assignedUserCount'),
      meta: { minScreen: 'sm' }
    },
    {
      id: 'actions',
      header: t('common:actions'),
      cell: ({ row }) => renderActions(row.original),
      meta: { width: '100px' }
    }
  ];

  return (
    <div className="StoragePlansTab">
      <SortingSelector size="large" sorting={sorting} options={sortingOptions} onChange={handleSortingChange} />
      <DataTable
        getRowId={storagePlan => storagePlan._id}
        columns={columns}
        data={displayedStoragePlans}
        loading={isLoading}
        loadingDelay={500}
      />
      <Button
        aria-label="New storage plan"
        className="mt-[30px] rounded-full"
        size="icon-lg"
        onClick={handleNewStoragePlanClick}
      >
        <IconPlus />
      </Button>
      <StoragePlanModal
        isLoading={isSaving}
        isOpen={isStoragePlanModalOpen}
        storagePlan={editedStoragePlan}
        storagePlanNamesInUse={storagePlanNamesInUse}
        onOk={handleModalOk}
        onCancel={handleModalCancel}
      />
    </div>
  );
}

export default StoragePlansTab;
