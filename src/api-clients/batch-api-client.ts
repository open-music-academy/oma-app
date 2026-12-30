import type { BatchType } from '../domain/constants.ts';
import HttpClient from './http-client.ts';

class BatchApiClient {
  static dependencies = [HttpClient];

  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  getBatch(batchId: string) {
    return this.httpClient
      .get(`/api/v1/batches/${encodeURIComponent(batchId)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  getLatestBatches() {
    return this.httpClient.get('/api/v1/latest-batches', { responseType: 'json' }).then(res => res.data);
  }

  postBatchRequest(batchType: BatchType) {
    return this.httpClient
      .post(`/api/v1/batch-request/${encodeURIComponent(batchType)}`, null, { responseType: 'json' })
      .then(res => res.data);
  }
}

export default BatchApiClient;
