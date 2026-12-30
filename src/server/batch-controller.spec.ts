import { type Stubbed, type TestRequest, partial } from '../test-types.ts';
import type { Request, Response } from 'express';
import type BatchService from '../services/batch-service.ts';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { MockRequest, MockResponse } from 'node-mocks-http';
import httpMocks from 'node-mocks-http';
import { EventEmitter } from 'node:events';
import uniqueId from '../utils/unique-id.ts';
import { assert, createSandbox } from 'sinon';
import BatchController from './batch-controller.ts';
import { BATCH_TYPE } from '../domain/constants.ts';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('admin-controller', () => {
  const sandbox = createSandbox();

  let batchService: Stubbed<BatchService>;

  let user: DbUser;
  let req: MockRequest<TestRequest>;
  let res: MockResponse<Response>;
  let sut: BatchController;

  beforeEach(() => {
    batchService = {
      createBatch: sandbox.stub()
    } as unknown as Stubbed<BatchService>;

    user = { _id: uniqueId.create() } as DbUser;

    sut = new BatchController(partial({}), batchService, partial({}));
  });

  afterEach(() => {
    sandbox.restore();
  });

  describe('handlePostBatchRequest', () => {
    const batchType = BATCH_TYPE.documentRegeneration;
    const batch = { _id: uniqueId.create(), batchType };
    beforeEach(
      () =>
        new Promise((resolve, reject) => {
          batchService.createBatch.withArgs({ batchType, user }).resolves(batch);

          req = httpMocks.createRequest({
            protocol: 'https',
            headers: { host: 'educandu.dev' },
            params: { batchType }
          });
          req.user = user;

          res = httpMocks.createResponse({ eventEmitter: EventEmitter });
          res.on('end', resolve);

          sut.handlePostBatchRequest(req!, res).catch(reject);
        })
    );

    it('should call batchService.createBatch with the batch type and user', () => {
      assert.calledWith(batchService.createBatch, { batchType, user });
    });

    it('should return the batch', () => {
      expect(res._getData()).toEqual(batch);
    });
  });
});
