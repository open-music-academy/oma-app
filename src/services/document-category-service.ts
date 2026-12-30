import type { DbUser } from '../domain/schemas/user-schemas.ts';
import type { DbLock } from '../stores/lock-store.ts';
import Logger from '../common/logger.ts';
import uniqueId from '../utils/unique-id.ts';
import LockStore from '../stores/lock-store.ts';
import { isInternalSourceType } from '../utils/source-utils.ts';
import TransactionRunner from '../stores/transaction-runner.ts';
import { SAVE_DOCUMENT_CATEGORY_RESULT } from '../domain/constants.ts';
import DocumentCategoryStore from '../stores/document-category-store.ts';
import GithubFlavoredMarkdown from '../common/github-flavored-markdown.ts';
import { consolidateCdnResourcesForSaving } from '../utils/cdn-resource-utils.ts';

const logger = new Logger(import.meta.url);

class DocumentCategoryService {
  static dependencies = [DocumentCategoryStore, LockStore, TransactionRunner, GithubFlavoredMarkdown];

  lockStore: LockStore;
  transactionRunner: TransactionRunner;
  documentCategoryStore: DocumentCategoryStore;
  githubFlavoredMarkdown: GithubFlavoredMarkdown;

  constructor(
    documentCategoryStore: DocumentCategoryStore,
    lockStore: LockStore,
    transactionRunner: TransactionRunner,
    githubFlavoredMarkdown: GithubFlavoredMarkdown
  ) {
    this.lockStore = lockStore;
    this.transactionRunner = transactionRunner;
    this.documentCategoryStore = documentCategoryStore;
    this.githubFlavoredMarkdown = githubFlavoredMarkdown;
  }

  getDocumentCategoryById(documentCategoryId: string) {
    return this.documentCategoryStore.getDocumentCategoryById(documentCategoryId);
  }

  getAllDocumentCategories() {
    return this.documentCategoryStore.getAllDocumentCategories();
  }

  getDocumentCategoriesByDocumentId(documentId: string) {
    return this.documentCategoryStore.getDocumentCategoriesByDocumentId(documentId);
  }

  async createDocumentCategory({
    name,
    iconUrl,
    description,
    user
  }: {
    name: string;
    iconUrl: string;
    description: string;
    user: DbUser;
  }) {
    const existingDocumentCategoryName = await this.documentCategoryStore.findDocumentCategoryByName(name);
    if (existingDocumentCategoryName) {
      return { result: SAVE_DOCUMENT_CATEGORY_RESULT.duplicateName, documentCategory: null };
    }

    const documentCategory = this._buildDocumentCategory({ name, description, iconUrl, user });

    logger.info(`Creating new document category with _id ${documentCategory._id} `);

    await this.documentCategoryStore.saveDocumentCategory(documentCategory);

    return { result: SAVE_DOCUMENT_CATEGORY_RESULT.success, documentCategory };
  }

  async updateDocumentCategory({
    documentCategoryId,
    name,
    iconUrl,
    description,
    user
  }: {
    documentCategoryId: string;
    name: string;
    iconUrl: string;
    description: string;
    user: DbUser;
  }) {
    const documentCategory = (await this.documentCategoryStore.getDocumentCategoryById(documentCategoryId))!;

    const existingDocumentCategoryWithName = await this.documentCategoryStore.findDocumentCategoryByName(name);
    if (existingDocumentCategoryWithName && existingDocumentCategoryWithName._id !== documentCategoryId) {
      return { result: SAVE_DOCUMENT_CATEGORY_RESULT.duplicateName, documentCategory };
    }

    logger.info(`Updating document category with _id ${documentCategory._id} `);

    const cdnResources = this._extractCdnResources({ iconUrl, description });

    await this.documentCategoryStore.saveDocumentCategory({
      ...documentCategory,
      name,
      iconUrl: iconUrl!,
      description,
      cdnResources,
      updatedOn: new Date(),
      updatedBy: user._id
    });

    const updatedDocumentCategory = await this.documentCategoryStore.getDocumentCategoryById(documentCategoryId);

    return { result: SAVE_DOCUMENT_CATEGORY_RESULT.success, documentCategory: updatedDocumentCategory };
  }

  async updateDocumentCategoryDocuments({
    documentCategoryId,
    documentIds,
    user
  }: {
    documentCategoryId: string;
    documentIds: string[];
    user: DbUser;
  }) {
    const documentCategory = (await this.documentCategoryStore.getDocumentCategoryById(documentCategoryId))!;

    logger.info(`Updating documentIds of document category with _id ${documentCategory._id} `);

    await this.documentCategoryStore.saveDocumentCategory({
      ...documentCategory,
      documentIds,
      updatedOn: new Date(),
      updatedBy: user._id
    });

    const updatedDocumentCategory = await this.documentCategoryStore.getDocumentCategoryById(documentCategoryId);

    return updatedDocumentCategory;
  }

  async deleteDocumentCategory(documentCategoryId: string) {
    await this.documentCategoryStore.deleteDocumentCategoryById(documentCategoryId);
  }

  async consolidateCdnResources(documentCategoryId: string) {
    let lock: DbLock | null | undefined;

    try {
      lock = await this.lockStore.takeDocumentCategoryLock(documentCategoryId);
      await this.transactionRunner.run(async session => {
        const documentCategory = (await this.documentCategoryStore.getDocumentCategoryById(documentCategoryId, {
          session
        }))!;
        const consolidatedDocumentCategory = {
          ...documentCategory,
          cdnResources: this._extractCdnResources(documentCategory)
        };
        await this.documentCategoryStore.saveDocumentCategory(consolidatedDocumentCategory, { session });
      });
    } finally {
      if (lock) {
        await this.lockStore.releaseLock(lock);
      }
    }
  }

  _buildDocumentCategory({
    name,
    description,
    iconUrl,
    user
  }: {
    name: string;
    description: string;
    iconUrl: string;
    user: DbUser;
  }) {
    const now = new Date();
    const cdnResources = this._extractCdnResources({ iconUrl, description });

    return {
      _id: uniqueId.create(),
      name,
      description,
      iconUrl,
      createdOn: now,
      createdBy: user._id,
      updatedOn: now,
      updatedBy: user._id,
      documentIds: [],
      cdnResources
    };
  }

  _extractCdnResources({ iconUrl, description }: { iconUrl: string; description: string }) {
    const rawCdnResources = this.githubFlavoredMarkdown.extractCdnResources(description);

    if (!!iconUrl && isInternalSourceType({ url: iconUrl })) {
      rawCdnResources.push(iconUrl);
    }

    return consolidateCdnResourcesForSaving(rawCdnResources);
  }
}

export default DocumentCategoryService;
