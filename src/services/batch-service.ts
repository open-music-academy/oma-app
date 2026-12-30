import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { DbBatch } from '../stores/batch-store.ts';
import type { BatchType, TaskType } from '../domain/constants.ts';
import httpErrors from 'http-errors';
import uniqueId from '../utils/unique-id.ts';
import TaskStore from '../stores/task-store.ts';
import LockStore from '../stores/lock-store.ts';
import RoomStore from '../stores/room-store.ts';
import UserStore from '../stores/user-store.ts';
import BatchStore from '../stores/batch-store.ts';
import SettingStore from '../stores/setting-store.ts';
import DocumentStore from '../stores/document-store.ts';
import TransactionRunner from '../stores/transaction-runner.ts';
import DocumentCategoryStore from '../stores/document-category-store.ts';
import { BATCH_TYPE, CDN_RESOURCES_CONSOLIDATION_TYPE, TASK_TYPE } from '../domain/constants.ts';

const { BadRequest, NotFound } = httpErrors;

const mapBatchTypeToTaskType = (batchType: BatchType) => {
  return (
    {
      [BATCH_TYPE.documentRegeneration]: TASK_TYPE.documentRegeneration,
      [BATCH_TYPE.documentValidation]: TASK_TYPE.documentValidation,
      [BATCH_TYPE.cdnResourcesConsolidation]: TASK_TYPE.cdnResourcesConsolidation
    }[batchType] || null
  );
};

class BatchService {
  static dependencies = [
    TransactionRunner,
    BatchStore,
    TaskStore,
    LockStore,
    DocumentStore,
    DocumentCategoryStore,
    RoomStore,
    UserStore,
    SettingStore
  ];

  transactionRunner: TransactionRunner;
  batchStore: BatchStore;
  taskStore: TaskStore;
  lockStore: LockStore;
  documentStore: DocumentStore;
  documentCategoryStore: DocumentCategoryStore;
  roomStore: RoomStore;
  userStore: UserStore;
  settingStore: SettingStore;

  constructor(
    transactionRunner: TransactionRunner,
    batchStore: BatchStore,
    taskStore: TaskStore,
    lockStore: LockStore,
    documentStore: DocumentStore,
    documentCategoryStore: DocumentCategoryStore,
    roomStore: RoomStore,
    userStore: UserStore,
    settingStore: SettingStore
  ) {
    this.transactionRunner = transactionRunner;
    this.batchStore = batchStore;
    this.taskStore = taskStore;
    this.lockStore = lockStore;
    this.documentStore = documentStore;
    this.documentCategoryStore = documentCategoryStore;
    this.roomStore = roomStore;
    this.userStore = userStore;
    this.settingStore = settingStore;
  }

  async createBatch({ batchType, user }: { batchType: BatchType; user: DbUser }) {
    const taskType = mapBatchTypeToTaskType(batchType);
    if (!taskType) {
      throw new BadRequest(`Invalid batch type: '${batchType}'`);
    }

    const existingActiveBatch = await this.batchStore.getUncompleteBatchByType(batchType);
    if (existingActiveBatch) {
      throw new BadRequest(`Another batch with type '${batchType}' is already in progress`);
    }

    const taskParams = await this._createTaskParams(taskType);

    const batch = this._createBatchObject(user._id, batchType);
    const tasks = taskParams.map(params => this._createTaskObject(batch._id, taskType, params));

    await this.transactionRunner.run(async session => {
      await this.batchStore.createBatch(batch, { session });
      await this.taskStore.addTasks(tasks, { session });
    });

    return batch;
  }

  _createBatchObject(userId: string, batchType: BatchType, batchParams: Record<string, unknown> = {}) {
    return {
      _id: uniqueId.create(),
      createdBy: userId,
      createdOn: new Date(),
      completedOn: null,
      batchType,
      batchParams,
      errors: []
    };
  }

  _createTaskObject(batchId: string, taskType: TaskType, taskParams: Record<string, string>) {
    return {
      _id: uniqueId.create(),
      batchId,
      taskType,
      processed: false,
      attempts: [],
      taskParams
    };
  }

  _createTaskParams(taskType: TaskType) {
    switch (taskType) {
      case TASK_TYPE.documentRegeneration:
      case TASK_TYPE.documentValidation:
        return this.documentStore.getAllDocumentIds().then(allDocumentIds => {
          return allDocumentIds.map(documentId => ({ documentId }));
        });
      case TASK_TYPE.cdnResourcesConsolidation:
        return Promise.all([
          this.documentStore.getAllDocumentIds().then(allDocumentIds => {
            return allDocumentIds.map(entityId => ({ type: CDN_RESOURCES_CONSOLIDATION_TYPE.document, entityId }));
          }),
          this.documentCategoryStore.getAllDocumentCategoryIds().then(allDocumentCategoryIds => {
            return allDocumentCategoryIds.map(entityId => ({
              type: CDN_RESOURCES_CONSOLIDATION_TYPE.documentCategory,
              entityId
            }));
          }),
          this.roomStore.getAllRoomIds().then(allRoomIds => {
            return allRoomIds.map(entityId => ({ type: CDN_RESOURCES_CONSOLIDATION_TYPE.room, entityId }));
          }),
          this.userStore.getAllUserIds().then(allUserIds => {
            return allUserIds.map(entityId => ({ type: CDN_RESOURCES_CONSOLIDATION_TYPE.user, entityId }));
          }),
          this.settingStore.getAllSettingIds().then(allSettingIds => {
            return allSettingIds.map(entityId => ({ type: CDN_RESOURCES_CONSOLIDATION_TYPE.setting, entityId }));
          })
        ]).then(taskParamGroups => taskParamGroups.flat());
      default:
        throw new BadRequest(`Invalid task type: '${taskType}'`);
    }
  }

  async _getProgressForBatch(batch: DbBatch) {
    if (batch.completedOn) {
      return 1;
    }

    const countGroups = await this.taskStore.countTasksWithBatchIdGroupedByProcessedStatus(batch._id);

    const stats = countGroups.reduce(
      (accumulator, current) => {
        accumulator.totalCount += current.count;
        const isProcessedGroup = current._id === true;

        if (isProcessedGroup) {
          accumulator.processedCount += current.count;
        }
        return accumulator;
      },
      { totalCount: 0, processedCount: 0 }
    );

    return stats.totalCount === 0 ? 1 : stats.processedCount / stats.totalCount;
  }

  async getBatchesWithProgress(batchType: BatchType) {
    const batches = await this.batchStore.getBatchesByType(batchType);

    return Promise.all(
      batches.map(async batch => {
        const progress = await this._getProgressForBatch(batch);
        return {
          ...batch,
          progress
        };
      })
    );
  }

  async getBatchDetails(id: string) {
    const batch = await this.batchStore.getBatchById(id);
    if (!batch) {
      throw new NotFound('Batch not found');
    }

    const tasks = await this.taskStore.getTasksByBatchId(id);
    const processedTasksCount = tasks.filter(task => task.processed).length;

    return Object.assign(batch, {
      tasks,
      progress: tasks.length === 0 ? 1 : processedTasksCount / tasks.length
    });
  }

  getLastBatch(batchType: BatchType) {
    return this.batchStore.getLastBatchByBatchType(batchType);
  }
}

export default BatchService;
