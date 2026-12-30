import type { z } from 'zod';
import type { createDocumentInputDataBodySchema } from '../domain/schemas/document-input-schemas.ts';
import HttpClient from './http-client.ts';

class DocumentInputApiClient {
  static dependencies = [HttpClient];

  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  getDocumentInput(documentInputId: string) {
    return this.httpClient
      .get(`/api/v1/doc-inputs/${encodeURIComponent(documentInputId)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  getDocumentInputsByDocumentId(documentId: string) {
    return this.httpClient
      .get(`/api/v1/doc-inputs/documents/${encodeURIComponent(documentId)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  getDocumentInputsByDocumentIdAndUserId({
    documentId,
    createdByUserId
  }: {
    documentId: string;
    createdByUserId: string;
  }) {
    return this.httpClient
      .get(
        `/api/v1/doc-inputs/documents/${encodeURIComponent(documentId)}?createdByUserId=${encodeURIComponent(createdByUserId)}`,
        { responseType: 'json' }
      )
      .then(res => res.data);
  }

  getDocumentInputsByRoomId(roomId: string) {
    return this.httpClient
      .get(`/api/v1/doc-inputs/rooms/${encodeURIComponent(roomId)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  getAllDocumentInputsCreatedByUser(userId: string) {
    return this.httpClient
      .get(`/api/v1/doc-inputs/users/${encodeURIComponent(userId)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  createDocumentInput({
    documentId,
    documentRevisionId,
    sections,
    pendingFileMap
  }: {
    documentId: string;
    documentRevisionId: string;
    sections: z.infer<typeof createDocumentInputDataBodySchema>['sections'];
    pendingFileMap: Record<string, File>;
  }) {
    const formData = new FormData();
    formData.append('documentInput', JSON.stringify({ documentId, documentRevisionId, sections }));
    Object.entries(pendingFileMap).forEach(([key, file]) => formData.append('files[]', file, key));

    return this.httpClient
      .post('/api/v1/doc-inputs', formData, {
        responseType: 'json'
      })
      .then(res => res.data);
  }

  createDocumentInputSectionComment({
    documentInputId,
    sectionKey,
    text
  }: {
    documentInputId: string;
    sectionKey: string;
    text: string;
  }) {
    return this.httpClient
      .post(
        `/api/v1/doc-inputs/${encodeURIComponent(documentInputId)}/sections/${encodeURIComponent(sectionKey)}/comments`,
        { text },
        { responseType: 'json' }
      )
      .then(res => res.data);
  }

  deleteDocumentInputSectionComment({
    documentInputId,
    sectionKey,
    commentKey
  }: {
    documentInputId: string;
    sectionKey: string;
    commentKey: string;
  }) {
    return this.httpClient
      .delete(
        `/api/v1/doc-inputs/${encodeURIComponent(documentInputId)}/sections/${encodeURIComponent(sectionKey)}/comments`,
        {
          data: { commentKey },
          responseType: 'json'
        }
      )
      .then(res => res.data);
  }

  hardDeleteDocumentInput(documentInputId: string) {
    return this.httpClient
      .delete('/api/v1/doc-inputs', {
        data: { documentInputId },
        responseType: 'json'
      })
      .then(res => res.data);
  }
}

export default DocumentInputApiClient;
