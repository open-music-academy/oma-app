import type { DbUser } from '../domain/schemas/user-schemas.ts';
import httpErrors from 'http-errors';
import DocumentStore from '../stores/document-store.ts';
import DocumentRatingStore from '../stores/document-rating-store.ts';

const { BadRequest, NotFound } = httpErrors;

class DocumentRatingService {
  static dependencies = [DocumentRatingStore, DocumentStore];

  documentRatingStore: DocumentRatingStore;
  documentStore: DocumentStore;

  constructor(documentRatingStore: DocumentRatingStore, documentStore: DocumentStore) {
    this.documentRatingStore = documentRatingStore;
    this.documentStore = documentStore;
  }

  getAllDocumentRatings() {
    return this.documentRatingStore.getAllDocumentRatings();
  }

  async getDocumentRatingsByDocumentIds(documentIds: string[]) {
    const existingRatings = await this.documentRatingStore.getDocumentRatingsByDocumentIds(documentIds);
    const existingRatingsByDocumentId = new Map(existingRatings.map(rating => [rating.documentId, rating]));
    return documentIds.map(
      documentId => existingRatingsByDocumentId.get(documentId) || this._createNonPersistedDocumentRating(documentId)
    );
  }

  async getDocumentRatingByDocumentId(documentId: string) {
    const existingRating = await this.documentRatingStore.getDocumentRatingByDocumentId(documentId);
    return existingRating || this._createNonPersistedDocumentRating(documentId);
  }

  getRating({ documentId, user }: { documentId: string; user: DbUser }) {
    return this.documentRatingStore.getRating({ documentId, userId: user._id });
  }

  async saveRating({ documentId, user, value }: { documentId: string; user: DbUser; value: number }) {
    const document = await this.documentStore.getDocumentById(documentId);
    if (!document) {
      throw new NotFound(`Document '${documentId}' not found.`);
    }

    if (!document.publicContext) {
      throw new BadRequest('Document ratings for non-public documents are not supported.');
    }

    if (!Number.isInteger(value) || value < 1 || value > 5) {
      throw new BadRequest('Rating must be an integer between 1 and 5.');
    }

    await this.documentRatingStore.saveRating({
      documentId,
      userId: user._id,
      value,
      ratedOn: new Date()
    });

    return this.documentRatingStore.getDocumentRatingByDocumentId(documentId);
  }

  async deleteRating({ documentId, user }: { documentId: string; user: DbUser }) {
    const document = await this.documentStore.getDocumentById(documentId);
    if (!document) {
      throw new NotFound(`Document '${documentId}' not found.`);
    }

    if (!document.publicContext) {
      throw new BadRequest('Document ratings for non-public documents are not supported.');
    }

    await this.documentRatingStore.deleteRating({
      documentId,
      userId: user._id
    });

    return this.documentRatingStore.getDocumentRatingByDocumentId(documentId);
  }

  _createNonPersistedDocumentRating(documentId: string) {
    return {
      _id: null,
      documentId,
      ratingsCount: 0,
      ratingsCountPerValue: [0, 0, 0, 0, 0],
      averageRatingValue: null
    };
  }
}

export default DocumentRatingService;
