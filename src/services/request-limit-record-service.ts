import type { Request } from 'express';
import RequestLimitRecordStore from '../stores/request-limit-record-store.ts';

export default class RequestLimitRecordService {
  static dependencies = [RequestLimitRecordStore];

  requestLimitRecordStore: RequestLimitRecordStore;

  constructor(requestLimitRecordStore: RequestLimitRecordStore) {
    this.requestLimitRecordStore = requestLimitRecordStore;
  }

  async incrementCount({
    req,
    expiresInMs,
    maxRequests
  }: {
    req: Pick<Request, 'path' | 'ip'>;
    expiresInMs: number;
    maxRequests: number;
  }) {
    const setExpiresOnOnInsert = new Date(Date.now() + expiresInMs);
    const record = await this.requestLimitRecordStore.createOrUpdateRequestLimitRecord({
      requestKey: req.path,
      ipAddress: req.ip!,
      setExpiresOnOnInsert,
      maxRequests
    });
    return record!.count;
  }
}
