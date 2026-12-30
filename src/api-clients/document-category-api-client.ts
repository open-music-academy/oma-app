import HttpClient from './http-client.ts';

class DocumentCategoryApiClient {
  static dependencies = [HttpClient];

  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  getDocumentCategories() {
    return this.httpClient.get('/api/v1/document-categories', { responseType: 'json' }).then(res => res.data);
  }

  createDocumentCategory({
    name,
    iconUrl,
    description
  }: {
    name: string;
    iconUrl: string | null;
    description: string;
  }) {
    return this.httpClient
      .post('/api/v1/document-categories', { name, iconUrl, description }, { responseType: 'json' })
      .then(res => res.data);
  }

  updateDocumentCategory({
    documentCategoryId,
    name,
    iconUrl,
    description
  }: {
    documentCategoryId: string;
    name: string;
    iconUrl: string | null;
    description: string;
  }) {
    return this.httpClient
      .patch(
        `/api/v1/document-categories/${encodeURIComponent(documentCategoryId)}`,
        { name, iconUrl, description },
        { responseType: 'json' }
      )
      .then(res => res.data);
  }

  updateDocumentCategoryDocuments({
    documentCategoryId,
    documentIds
  }: {
    documentCategoryId: string;
    documentIds: string[];
  }) {
    return this.httpClient
      .patch(
        `/api/v1/document-categories/${encodeURIComponent(documentCategoryId)}/documents`,
        { documentIds },
        { responseType: 'json' }
      )
      .then(res => res.data);
  }

  deleteDocumentCategory({ documentCategoryId }: { documentCategoryId: string }) {
    return this.httpClient
      .delete(`/api/v1/document-categories/${encodeURIComponent(documentCategoryId)}`, { responseType: 'json' })
      .then(res => res.data);
  }
}

export default DocumentCategoryApiClient;
