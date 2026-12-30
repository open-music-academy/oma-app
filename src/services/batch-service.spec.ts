import { type Stubbed, partial } from '../test-types.ts';
import type { Container } from '../common/di.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { DbDocument } from '../domain/schemas/document-schemas.ts';
import httpErrors from 'http-errors';
import { createSandbox } from 'sinon';
import Database from '../stores/database.ts';
import BatchService from './batch-service.ts';
import TaskStore from '../stores/task-store.ts';
import { BATCH_TYPE, TASK_TYPE } from '../domain/constants.ts';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createTestDocument,
  destroyTestEnvironment,
  pruneTestEnvironment,
  setupTestEnvironment,
  createTestUser
} from '../test-helper.ts';

const { BadRequest } = httpErrors;

describe('batch-service', () => {
  const sandbox = createSandbox();
  const now = new Date();

  let db: Database;
  let sut: BatchService;
  let user: DbUser;
  let container: Container;
  let taskStore: Stubbed<TaskStore>;

  beforeAll(async () => {
    container = await setupTestEnvironment();

    taskStore = container.get(TaskStore) as Stubbed<TaskStore>;
    sut = container.get(BatchService);
    db = container.get(Database);

    user = await createTestUser(container);
  });

  afterAll(async () => {
    await destroyTestEnvironment(container);
  });

  beforeEach(() => {
    sandbox.useFakeTimers({ now, toFake: ['Date'] });
  });

  afterEach(async () => {
    await pruneTestEnvironment(container);
    sandbox.restore();
  });

  describe('createBatch', () => {
    const batchType = BATCH_TYPE.documentRegeneration;
    let testDocument: DbDocument;

    beforeEach(async () => {
      testDocument = await createTestDocument(container, user, {
        title: 'Title',
        shortDescription: 'Description',
        slug: 'my-doc',
        language: 'en',
        sections: [],
        tags: ['tag-1']
      });
    });

    describe('when a running batch with the same type already exists', () => {
      beforeEach(async () => {
        await sut.createBatch({ batchType, user });
      });

      it('should return null', async () => {
        await expect(() => sut.createBatch({ batchType, user })).rejects.toThrow(BadRequest);
      });
    });

    describe('when a new batch is created', () => {
      let batch: Awaited<ReturnType<BatchService['createBatch']>>;
      beforeEach(async () => {
        batch = await sut.createBatch({ batchType, user });
      });

      it('should create the new batch', () => {
        expect(batch).toEqual({
          _id: expect.stringMatching(/\w+/),
          createdBy: user._id,
          createdOn: now,
          completedOn: null,
          batchType: BATCH_TYPE.documentRegeneration,
          batchParams: {},
          errors: []
        });
      });

      it('should create the according tasks', async () => {
        const tasks = await taskStore.getTasksByBatchId(batch._id);
        expect(tasks).toEqual([
          {
            _id: expect.stringMatching(/\w+/),
            batchId: batch._id,
            taskType: TASK_TYPE.documentRegeneration,
            processed: false,
            attempts: [],
            taskParams: {
              documentId: testDocument._id
            }
          }
        ]);
      });
    });
  });

  describe('_getProgressForBatch', () => {
    beforeEach(() => {
      sandbox.stub(taskStore, 'countTasksWithBatchIdGroupedByProcessedStatus');
    });

    describe('when the batch is completed', () => {
      it('should return 1', async () => {
        const result = await sut._getProgressForBatch(partial({ completedOn: new Date() }));
        expect(result).toEqual(1);
      });
    });

    describe('when the total count is 0', () => {
      it('should return 1', async () => {
        taskStore.countTasksWithBatchIdGroupedByProcessedStatus.resolves([
          { _id: true, count: 0 },
          { _id: false, count: 0 }
        ]);

        const result = await sut._getProgressForBatch(partial({ _id: '123' }));
        expect(result).toEqual(1);
      });
    });

    describe('when the processed count matches the total count', () => {
      it('should return 1', async () => {
        taskStore.countTasksWithBatchIdGroupedByProcessedStatus.resolves([
          { _id: true, count: 15 },
          { _id: false, count: 0 }
        ]);

        const result = await sut._getProgressForBatch(partial({ _id: '123' }));
        expect(result).toEqual(1);
      });
    });

    describe('when the total count matches is half of the total count', () => {
      it('should return 0.5', async () => {
        taskStore.countTasksWithBatchIdGroupedByProcessedStatus.resolves([
          { _id: true, count: 15 },
          { _id: false, count: 15 }
        ]);

        const result = await sut._getProgressForBatch(partial({ _id: '123' }));
        expect(result).toEqual(0.5);
      });
    });
  });

  describe('getBatchesWithProgress', () => {
    let result: Awaited<ReturnType<BatchService['getBatchesWithProgress']>>;
    let documents: DbDocument[];
    const batchType = BATCH_TYPE.documentRegeneration;

    beforeEach(async () => {
      documents = [
        await createTestDocument(container, user, {
          _id: 'v5NSMktadhzquVUAEdzAKg',
          title: 'doc-1',
          slug: 'doc-1',
          language: 'en',
          sections: [],
          tags: ['tag-1']
        }),
        await createTestDocument(container, user, {
          _id: 'sueoX7WCUtSUHT9cWE6UMq',
          title: 'doc-2',
          slug: 'doc-2',
          language: 'en',
          sections: [],
          tags: ['tag-2']
        })
      ] as DbDocument[];

      await sut.createBatch({ batchType, user });
      await db.tasks.updateOne({ taskParams: { documentId: documents[0]._id } }, { $set: { processed: true } });
      result = await sut.getBatchesWithProgress(batchType);
    });

    it('should return the batch', () => {
      expect(result).toEqual([
        {
          _id: expect.stringMatching(/\w+/),
          createdBy: user._id,
          createdOn: expect.any(Date),
          completedOn: null,
          batchType,
          batchParams: {},
          errors: [],
          progress: 0.5
        }
      ]);
    });

    it('should add the correct progress', () => {
      expect(result[0].progress).toEqual(0.5);
    });
  });

  describe('getBatchDetails', () => {
    let result: Awaited<ReturnType<BatchService['getBatchDetails']>>;
    let documents: DbDocument[];
    let createdBatchId: string;
    const batchType = BATCH_TYPE.documentRegeneration;

    beforeEach(async () => {
      documents = [
        await createTestDocument(container, user, {
          _id: 'v5NSMktadhzquVUAEdzAKg',
          title: 'doc-1',
          slug: 'doc-1',
          language: 'en',
          sections: [],
          tags: ['tag-1']
        }),
        await createTestDocument(container, user, {
          _id: 'sueoX7WCUtSUHT9cWE6UMq',
          title: 'doc-2',
          slug: 'doc-2',
          language: 'en',
          sections: [],
          tags: ['tag-2']
        })
      ] as DbDocument[];

      await sut.createBatch({ batchType, user });
      await db.tasks.updateOne({ 'taskParams.documentId': documents[0]._id }, { $set: { processed: true } });
      const dbEntries = await db.batches.find({}).toArray();
      createdBatchId = dbEntries[0]._id;
      result = await sut.getBatchDetails(createdBatchId);
    });

    it('should return the batch', () => {
      expect(result).toEqual({
        _id: createdBatchId,
        createdBy: user._id,
        createdOn: expect.any(Date),
        completedOn: null,
        batchType,
        batchParams: {},
        errors: [],
        progress: 0.5,
        tasks: expect.arrayContaining([
          {
            _id: expect.stringMatching(/\w+/),
            attempts: [],
            batchId: createdBatchId,
            processed: true,
            taskParams: {
              documentId: documents[0]._id
            },
            taskType: 'document-regeneration'
          },
          {
            _id: expect.stringMatching(/\w+/),
            attempts: [],
            batchId: createdBatchId,
            processed: false,
            taskParams: {
              documentId: documents[1]._id
            },
            taskType: 'document-regeneration'
          }
        ])
      });
    });

    it('should calculate the right progress', () => {
      expect(result.progress).toEqual(0.5);
    });
  });
});
