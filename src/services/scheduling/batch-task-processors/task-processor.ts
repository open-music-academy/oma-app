import type { DbLock } from '../../../stores/lock-store.ts';
import type { JobContext } from '../job-types.ts';
import Logger from '../../../common/logger.ts';
import { serializeError } from 'serialize-error';
import type { DbTask, DbTaskAttempt } from '../../../stores/task-store.ts';
import type { TaskType } from '../../../domain/constants.ts';
import LockStore from '../../../stores/lock-store.ts';
import TaskStore from '../../../stores/task-store.ts';
import { TASK_TYPE } from '../../../domain/constants.ts';
import DocumentValidationTaskProcessor from './document-validation-task-processor.ts';
import DocumentRegenerationTaskProcessor from './document-regeneration-task-processor.ts';
import CdnResourcesConsolidationTaskProcessor from './cdn-resources-consolidation-task-processor.ts';

const logger = new Logger(import.meta.url);

const MAX_TASK_PROCESSING_ATTEMPTS = 3;

type TaskTypeProcessor = {
  process(task: DbTask, batchParams: Record<string, unknown>, context: JobContext): Promise<void>;
};

export default class TaskProcessor {
  static dependencies = [
    TaskStore,
    LockStore,
    DocumentValidationTaskProcessor,
    DocumentRegenerationTaskProcessor,
    CdnResourcesConsolidationTaskProcessor
  ];

  taskStore: TaskStore;
  lockStore: LockStore;

  taskProcessors: Record<TaskType, TaskTypeProcessor>;

  constructor(
    taskStore: TaskStore,
    lockStore: LockStore,
    documentValidationTaskProcessor: DocumentValidationTaskProcessor,
    documentRegenerationTaskProcessor: DocumentRegenerationTaskProcessor,
    cdnResourcesConsolidationTaskProcessor: CdnResourcesConsolidationTaskProcessor
  ) {
    this.taskStore = taskStore;
    this.lockStore = lockStore;

    this.taskProcessors = {
      [TASK_TYPE.documentValidation]: documentValidationTaskProcessor,
      [TASK_TYPE.documentRegeneration]: documentRegenerationTaskProcessor,
      [TASK_TYPE.cdnResourcesConsolidation]: cdnResourcesConsolidationTaskProcessor
    };
  }

  async process(taskId: string, batchParams: Record<string, unknown>, context: JobContext) {
    let lock: DbLock;
    try {
      lock = await this.lockStore.takeTaskLock(taskId);
    } catch {
      logger.debug(`Failed to take lock for task ${taskId}, will return`);
      return;
    }

    try {
      const nextTask = await this.taskStore.getUnprocessedTaskById(taskId);
      if (!nextTask) {
        return;
      }

      if (context.cancellationRequested) {
        logger.debug('Cancellation requested, will not attempt processing the task');
        return;
      }

      const currentAttempt: DbTaskAttempt = {
        startedOn: new Date(),
        completedOn: null,
        errors: []
      };

      let hasFailedIrrecoverably = false;

      const taskProcessor = this.taskProcessors[nextTask.taskType];
      if (!taskProcessor) {
        throw new Error(`Task type ${nextTask.taskType} is unknown`);
      }

      try {
        await taskProcessor.process(nextTask, batchParams, context);
      } catch (processingError) {
        hasFailedIrrecoverably = !!(processingError as { isIrrecoverable?: boolean }).isIrrecoverable;
        currentAttempt.errors.push(serializeError(processingError));
      }

      currentAttempt.completedOn = new Date();
      nextTask.attempts.push(currentAttempt);

      nextTask.processed =
        currentAttempt.errors.length === 0
        || hasFailedIrrecoverably
        || nextTask.attempts.length >= MAX_TASK_PROCESSING_ATTEMPTS;

      await this.taskStore.saveTask(nextTask);
    } finally {
      await this.lockStore.releaseLock(lock);
    }
  }
}
