import type { z } from 'zod';
import type {
  createDocumentDataBodySchema,
  patchDocSectionsBodySchema,
  publishDocumentBodySchema,
  updateDocumentMetadataBodySchema
} from '../domain/schemas/document-schemas.ts';
import HttpClient from './http-client.ts';

class DocumentApiClient {
  static dependencies = [HttpClient];

  httpClient: HttpClient;

  constructor(httpClient: HttpClient) {
    this.httpClient = httpClient;
  }

  getDocument(documentId: string) {
    return this.httpClient
      .get(`/api/v1/docs/${encodeURIComponent(documentId)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  getSearchableDocumentsTitles({ query }: { query: string }) {
    return this.httpClient
      .get(`/api/v1/docs/titles?query=${encodeURIComponent(query || '')}`, { responseType: 'json' })
      .then(res => res.data);
  }

  getHomepageDocuments() {
    return this.httpClient.get('/api/v1/docs/homepage', { responseType: 'json' }).then(res => res.data);
  }

  getContentManagementDocuments() {
    return this.httpClient.get('/api/v1/docs/content-management', { responseType: 'json' }).then(res => res.data);
  }

  getStatisticsDocuments() {
    return this.httpClient.get('/api/v1/docs/statistics', { responseType: 'json' }).then(res => res.data);
  }

  getDocumentRevisions(documentId: string) {
    return this.httpClient
      .get(`/api/v1/docs/${encodeURIComponent(documentId)}/revisions`, { responseType: 'json' })
      .then(res => res.data);
  }

  getDocumentTagSuggestions(tagsSuggestionQuery: string) {
    return this.httpClient
      .get(`/api/v1/docs/tags/${encodeURIComponent(tagsSuggestionQuery)}`, { responseType: 'json' })
      .then(res => res.data);
  }

  getPublicNonArchivedDocumentsByContributingUser({
    userId,
    createdOnly = false
  }: {
    userId: string;
    createdOnly?: boolean;
  }) {
    return this.httpClient
      .get(`/api/v1/docs/users/${encodeURIComponent(userId)}?createdOnly=${encodeURIComponent(createdOnly)}`, {
        responseType: 'json'
      })
      .then(res => res.data);
  }

  createDocument(data: z.infer<typeof createDocumentDataBodySchema>) {
    return this.httpClient.post('/api/v1/docs', data, { responseType: 'json' }).then(res => res.data);
  }

  updateDocumentMetadata({
    documentId,
    metadata,
    revisionCreatedBecause = ''
  }: {
    documentId: string;
    metadata: z.infer<typeof updateDocumentMetadataBodySchema>['metadata'];
    revisionCreatedBecause?: string;
  }) {
    return this.httpClient
      .patch(
        `/api/v1/docs/${encodeURIComponent(documentId)}/metadata`,
        { metadata, revisionCreatedBecause },
        { responseType: 'json' }
      )
      .then(res => res.data);
  }

  publishDocument({
    documentId,
    metadata
  }: {
    documentId: string;
    metadata: z.infer<typeof publishDocumentBodySchema>['metadata'];
  }) {
    return this.httpClient
      .patch(`/api/v1/docs/${encodeURIComponent(documentId)}/publish`, { metadata }, { responseType: 'json' })
      .then(res => res.data);
  }

  updateDocumentSections({
    documentId,
    sections,
    revisionCreatedBecause = ''
  }: {
    documentId: string;
    sections: z.infer<typeof patchDocSectionsBodySchema>['sections'];
    revisionCreatedBecause?: string;
  }) {
    return this.httpClient
      .patch(
        `/api/v1/docs/${encodeURIComponent(documentId)}/sections`,
        { sections, revisionCreatedBecause },
        { responseType: 'json' }
      )
      .then(res => res.data);
  }

  restoreDocumentRevision({
    documentId,
    revisionId,
    revisionRestoredBecause = ''
  }: {
    documentId: string;
    revisionId: string;
    revisionRestoredBecause?: string;
  }) {
    return this.httpClient
      .patch(
        `/api/v1/docs/${encodeURIComponent(documentId)}/restore`,
        { revisionId, revisionRestoredBecause },
        { responseType: 'json' }
      )
      .then(res => res.data);
  }

  hardDeleteSection({
    documentId,
    sectionKey,
    sectionRevision,
    reason,
    deleteAllRevisions
  }: {
    documentId: string;
    sectionKey: string;
    sectionRevision: string;
    reason: string;
    deleteAllRevisions: boolean;
  }) {
    return this.httpClient
      .delete('/api/v1/docs/sections', {
        data: {
          documentId,
          sectionKey,
          sectionRevision,
          reason,
          deleteAllRevisions: !!deleteAllRevisions
        },
        responseType: 'json'
      })
      .then(res => res.data);
  }

  hardDeletePrivateDocument(documentId: string) {
    return this.httpClient
      .delete('/api/v1/docs', {
        data: { documentId },
        responseType: 'json'
      })
      .then(res => res.data);
  }
}

export default DocumentApiClient;
