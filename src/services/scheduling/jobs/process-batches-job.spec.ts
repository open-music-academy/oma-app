import type { JobContext } from '../job-types.ts';
import type { Stubbed } from '../../../test-types.ts';
import type { Container } from '../../../common/di.ts';
import type { DbTask } from '../../../stores/task-store.ts';
import type { DbBatch } from '../../../stores/batch-store.ts';
import { assert, createSandbox } from 'sinon';
import TaskStore from '../../../stores/task-store.ts';
import BatchStore from '../../../stores/batch-store.ts';
import ProcessBatchesJob from './process-batches-job.ts';
import TaskProcessor from '../batch-task-processors/task-processor.ts';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { destroyTestEnvironment, pruneTestEnvironment, setupTestEnvironment } from '../../../test-helper.ts';

describe('process-batches-job', () => {
  const now = new Date();
  const sandbox = createSandbox();

  let sut: ProcessBatchesJob;
  let ctx: JobContext;
  let result: Awaited<ReturnType<ProcessBatchesJob['process']>>;
  let container: Container;
  let taskStore: Stubbed<TaskStore>;
  let batchStore: Stubbed<BatchStore>;
  let taskProcessor: Stubbed<TaskProcessor>;

  beforeAll(async () => {
    container = await setupTestEnvironment();
    taskStore = container.get(TaskStore) as Stubbed<TaskStore>;
    batchStore = container.get(BatchStore) as Stubbed<BatchStore>;
    taskProcessor = container.get(TaskProcessor) as Stubbed<TaskProcessor>;
    sut = container.get(ProcessBatchesJob);
  });

  beforeEach(() => {
    sandbox.useFakeTimers({ now, toFake: ['Date'] });
    sandbox.stub(taskStore, 'getRandomUnprocessedTaskWithBatchId');
    sandbox.stub(batchStore, 'getUncompletedBatch');
    sandbox.stub(batchStore, 'saveBatch');
    sandbox.stub(taskProcessor, 'process');
  });

  afterAll(async () => {
    await destroyTestEnvironment(container);
  });

  afterEach(async () => {
    await pruneTestEnvironment(container);
    sandbox.restore();
  });

  describe('process', () => {
    describe('when there are no batches to process', () => {
      beforeEach(async () => {
        ctx = { cancellationRequested: false } as JobContext;
        batchStore.getUncompletedBatch.resolves(null);

        result = await sut.process(ctx);
      });

      it('should call batchStore.getUncompletedBatch', () => {
        assert.called(batchStore.getUncompletedBatch);
      });

      it('should not call taskStore.getRandomUnprocessedTaskWithBatchId', () => {
        assert.notCalled(taskStore.getRandomUnprocessedTaskWithBatchId);
      });

      it('should not call taskProcessor.process', () => {
        assert.notCalled(taskProcessor.process);
      });

      it('should return false', () => {
        expect(result).toBe(false);
      });
    });

    describe('when there are no tasks to process', () => {
      let uncompletedBatch: DbBatch;
      let expectedBatch: DbBatch;

      beforeEach(async () => {
        uncompletedBatch = { _id: 'batchId', batchParams: {} } as DbBatch;
        expectedBatch = { ...uncompletedBatch, completedOn: now } as DbBatch;
        ctx = { cancellationRequested: false } as JobContext;
        batchStore.getUncompletedBatch.resolves(uncompletedBatch);
        taskStore.getRandomUnprocessedTaskWithBatchId.resolves(null);

        result = await sut.process(ctx);
      });

      it('should call taskStore.getRandomUnprocessedTaskWithBatchId', () => {
        assert.calledWith(taskStore.getRandomUnprocessedTaskWithBatchId, 'batchId');
      });

      it('should complete the batch', () => {
        assert.calledWith(batchStore.saveBatch, expectedBatch);
      });

      it('should not call taskProcessor.process', () => {
        assert.notCalled(taskProcessor.process);
      });

      it('should return false', () => {
        expect(result).toBe(false);
      });
    });

    describe('when there are tasks to process', () => {
      let uncompletedBatch: DbBatch;
      let nextCandidateTask: DbTask;

      beforeEach(async () => {
        uncompletedBatch = { _id: 'batchId', batchParams: {} } as DbBatch;
        nextCandidateTask = { _id: 'taskId' } as DbTask;
        ctx = { cancellationRequested: false } as JobContext;
        batchStore.getUncompletedBatch.resolves(uncompletedBatch);
        taskStore.getRandomUnprocessedTaskWithBatchId.resolves(nextCandidateTask);

        result = await sut.process(ctx);
      });

      it('should call taskStore.getRandomUnprocessedTaskWithBatchId', () => {
        assert.calledWith(taskStore.getRandomUnprocessedTaskWithBatchId, 'batchId');
      });

      it('should not complete the batch', () => {
        assert.notCalled(batchStore.saveBatch);
      });

      it('should call taskProcessor.process', () => {
        assert.calledWith(taskProcessor.process, nextCandidateTask._id, uncompletedBatch.batchParams, ctx);
      });

      it('should return true', () => {
        expect(result).toBe(true);
      });
    });

    describe('when cancellation is requested', () => {
      let uncompletedBatch: DbBatch;
      let nextCandidateTask: DbTask;

      beforeEach(async () => {
        uncompletedBatch = { batchParams: {} } as DbBatch;
        nextCandidateTask = { _id: 'taskId' } as DbTask;
        ctx = { cancellationRequested: true } as JobContext;
        batchStore.getUncompletedBatch.resolves(uncompletedBatch);
        taskStore.getRandomUnprocessedTaskWithBatchId.resolves(nextCandidateTask);

        result = await sut.process(ctx);
      });

      it('should not call taskStore.getRandomUnprocessedTaskWithBatchId', () => {
        assert.notCalled(taskStore.getRandomUnprocessedTaskWithBatchId);
      });

      it('should not complete the batch', () => {
        assert.notCalled(batchStore.saveBatch);
      });

      it('should not call taskProcessor.process', () => {
        assert.notCalled(taskProcessor.process);
      });

      it('should return true', () => {
        expect(result).toBe(true);
      });
    });
  });
});
