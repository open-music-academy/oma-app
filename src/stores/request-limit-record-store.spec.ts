import type { Container } from '../common/di.ts';
import { createSandbox } from 'sinon';
import RequestLimitRecordStore from './request-limit-record-store.ts';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { destroyTestEnvironment, setupTestEnvironment, pruneTestEnvironment } from '../test-helper.ts';

describe('request-limit-record-store', () => {
  let sut: RequestLimitRecordStore;
  let container: Container;
  // The collection has a TTL index on expiresOn, and MongoDB's TTL monitor (every 60 s) uses the real
  // clock. With the fake clock at the real time, records written during the test are already expired
  // and can be deleted between two calls. One hour ahead keeps them for the test's duration.
  const now = new Date(Date.now() + 60 * 60 * 1000);
  const sandbox = createSandbox();

  beforeAll(async () => {
    container = await setupTestEnvironment();
    sut = container.get(RequestLimitRecordStore);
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

  describe('createOrUpdateRequestLimitRecord', () => {
    let result: Awaited<ReturnType<RequestLimitRecordStore['createOrUpdateRequestLimitRecord']>>;
    const ipAddress = '192.168.0.1';
    const requestKey = '/api/v1/users/login';
    const maxRequests = 3;

    describe('when called for the first time, while having maxRequests set to 3', () => {
      beforeEach(async () => {
        result = await sut.createOrUpdateRequestLimitRecord({
          ipAddress,
          requestKey,
          setExpiresOnOnInsert: new Date(),
          maxRequests
        });
      });

      it('should return 1', () => {
        expect(result!.count).toBe(1);
      });
    });

    describe('when called 2 times, while having maxRequests set to 3', () => {
      let initialExpiry: Date;
      let secondExpiry: Date;

      beforeEach(async () => {
        initialExpiry = new Date();
        secondExpiry = new Date(sandbox.clock.tick(1000));
        await sut.createOrUpdateRequestLimitRecord({
          ipAddress,
          requestKey,
          setExpiresOnOnInsert: initialExpiry,
          maxRequests
        });
        result = await sut.createOrUpdateRequestLimitRecord({
          ipAddress,
          requestKey,
          setExpiresOnOnInsert: secondExpiry,
          maxRequests
        });
      });

      it('should return 2', () => {
        expect(result!.count).toBe(2);
      });

      it('should keep the initial expiry date', () => {
        expect(result!.expiresOn).toEqual(initialExpiry);
      });
    });

    describe('when called 3 times, while having maxRequests set to 3', () => {
      beforeEach(async () => {
        await sut.createOrUpdateRequestLimitRecord({
          ipAddress,
          requestKey,
          setExpiresOnOnInsert: new Date(),
          maxRequests
        });
        await sut.createOrUpdateRequestLimitRecord({
          ipAddress,
          requestKey,
          setExpiresOnOnInsert: new Date(),
          maxRequests
        });
        result = await sut.createOrUpdateRequestLimitRecord({
          ipAddress,
          requestKey,
          setExpiresOnOnInsert: new Date(),
          maxRequests
        });
      });

      it('should return 3', () => {
        expect(result!.count).toBe(3);
      });
    });

    describe('when called 4 times, while having maxRequests set to 3', () => {
      beforeEach(async () => {
        await sut.createOrUpdateRequestLimitRecord({
          ipAddress,
          requestKey,
          setExpiresOnOnInsert: new Date(),
          maxRequests
        });
        await sut.createOrUpdateRequestLimitRecord({
          ipAddress,
          requestKey,
          setExpiresOnOnInsert: new Date(),
          maxRequests
        });
        await sut.createOrUpdateRequestLimitRecord({
          ipAddress,
          requestKey,
          setExpiresOnOnInsert: new Date(),
          maxRequests
        });
        result = await sut.createOrUpdateRequestLimitRecord({
          ipAddress,
          requestKey,
          setExpiresOnOnInsert: new Date(),
          maxRequests
        });
      });

      it('should return 3', () => {
        expect(result!.count).toBe(3);
      });
    });
  });
});
