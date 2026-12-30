import HttpClient from './http-client.ts';

class MediaTrashApiClient {
  static dependencies = [HttpClient];

  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  getContentManagementMediaTrashItems() {
    return this.httpClient
      .get('/api/v1/media-trash/items/content-management', { responseType: 'json' })
      .then(res => res.data);
  }

  deleteMediaTrashItem({ mediaTrashItemId }: { mediaTrashItemId: string }) {
    return this.httpClient
      .delete(`/api/v1/media-trash/items/${encodeURIComponent(mediaTrashItemId)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  restoreMediaTrashItem({ mediaTrashItemId }: { mediaTrashItemId: string }) {
    return this.httpClient
      .post('/api/v1/media-trash/restored-items', { mediaTrashItemId }, { responseType: 'json' })
      .then(res => res.data);
  }
}

export default MediaTrashApiClient;
