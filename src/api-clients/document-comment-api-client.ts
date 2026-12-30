import HttpClient from './http-client.ts';

class DocumentCommentApiClient {
  static dependencies = [HttpClient];

  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  addDocumentComment({ documentId, topic, text }: { documentId: string; topic: string; text: string }) {
    return this.httpClient
      .put('/api/v1/document-comments', { documentId, topic, text }, { responseType: 'json' })
      .then(res => res.data);
  }

  updateDocumentCommentsTopic({
    documentId,
    oldTopic,
    newTopic
  }: {
    documentId: string;
    oldTopic: string;
    newTopic: string;
  }) {
    return this.httpClient
      .post('/api/v1/document-comments/topic', { documentId, oldTopic, newTopic }, { responseType: 'json' })
      .then(res => res.data);
  }

  deleteDocumentComment({ documentCommentId }: { documentCommentId: string }) {
    return this.httpClient
      .delete(`/api/v1/document-comments/${encodeURIComponent(documentCommentId)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  getAllDocumentComments({ documentId }: { documentId: string }) {
    return this.httpClient
      .get(`/api/v1/document-comments?documentId=${encodeURIComponent(documentId)}`, { responseType: 'json' })
      .then(res => res.data);
  }
}

export default DocumentCommentApiClient;
