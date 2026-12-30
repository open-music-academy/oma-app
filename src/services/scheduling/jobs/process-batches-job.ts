import type { AlwaysRunningJob, JobContext } from '../job-types.ts';
import Logger from '../../../common/logger.ts';
import { serializeError } from 'serialize-error';
import TaskStore from '../../../stores/task-store.ts';
import BatchStore from '../../../stores/batch-store.ts';
import TaskProcessor from '../batch-task-processors/task-processor.ts';

const logger = new Logger(import.meta.url);

const IDLE_POLL_INTERVAL_IN_MS = 10000;
const BUSY_POLL_INTERVAL_IN_MS = 200;

export default class ProcessBatchesJob implements AlwaysRunningJob {
  static dependencies = [BatchStore, TaskStore, TaskProcessor];

  name: string;
  idlePollIntervalInMs: number;
  busyPollIntervalInMs: number;
  batchStore: BatchStore;
  taskStore: TaskStore;
  taskProcessor: TaskProcessor;

  constructor(batchStore: BatchStore, taskStore: TaskStore, taskProcessor: TaskProcessor) {
    this.name = 'process-batches';
    this.batchStore = batchStore;
    this.taskStore = taskStore;
    this.taskProcessor = taskProcessor;
    this.idlePollIntervalInMs = Number(process.env.IDLE_POLL_INTERVAL_IN_MS) || IDLE_POLL_INTERVAL_IN_MS;
    this.busyPollIntervalInMs = Number(process.env.BUSY_POLL_INTERVAL_IN_MS) || BUSY_POLL_INTERVAL_IN_MS;
  }

  async process(context: JobContext) {
    let uncompletedBatch;

    try {
      uncompletedBatch = await this.batchStore.getUncompletedBatch();
      if (!uncompletedBatch) {
        logger.debug('No batches to process, will return');
        return false;
      }

      if (context.cancellationRequested) {
        return true;
      }

      const nextCandidateTask = await this.taskStore.getRandomUnprocessedTaskWithBatchId(uncompletedBatch._id);

      if (!nextCandidateTask) {
        logger.debug('No tasks to process, will complete the batch');
        uncompletedBatch.completedOn = new Date();
        await this.batchStore.saveBatch(uncompletedBatch);
        return false;
      }

      if (context.cancellationRequested) {
        return true;
      }

      try {
        await this.taskProcessor.process(nextCandidateTask._id, uncompletedBatch.batchParams, context);
      } catch (taskProcessingError) {
        logger.error(`Error processing task '${nextCandidateTask._id}': `, taskProcessingError);

        uncompletedBatch.errors = [...(uncompletedBatch.errors || []), serializeError(taskProcessingError)].slice(-10);
        await this.batchStore.saveBatch(uncompletedBatch);

        return false;
      }

      return true;
    } catch (error) {
      logger.error(`Error processing batch '${uncompletedBatch?._id}': `, error);
      return false;
    }
  }
}
