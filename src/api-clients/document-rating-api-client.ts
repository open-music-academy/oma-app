import HttpClient from './http-client.ts';

class DocumentRatingApiClient {
  static dependencies = [HttpClient];

  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  getRating({ documentId }: { documentId: string }) {
    return this.httpClient
      .get(`/api/v1/document-ratings/${encodeURIComponent(documentId)}/ratings`, { responseType: 'json' })
      .then(res => res.data);
  }

  saveRating({ documentId, value }: { documentId: string; value: number }) {
    return this.httpClient
      .post(`/api/v1/document-ratings/${encodeURIComponent(documentId)}/ratings`, { value }, { responseType: 'json' })
      .then(res => res.data);
  }

  deleteRating({ documentId }: { documentId: string }) {
    return this.httpClient
      .delete(`/api/v1/document-ratings/${encodeURIComponent(documentId)}/ratings`, { responseType: 'json' })
      .then(res => res.data);
  }

  getContentManagementDocumentRatings() {
    return this.httpClient
      .get('/api/v1/document-ratings/content-management', { responseType: 'json' })
      .then(res => res.data);
  }
}

export default DocumentRatingApiClient;
