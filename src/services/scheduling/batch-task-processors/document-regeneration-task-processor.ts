import type { DbTask } from '../../../stores/task-store.ts';
import type { TaskContext } from '../job-types.ts';
import Logger from '../../../common/logger.ts';
import DocumentService from '../../document-service.ts';

const logger = new Logger(import.meta.url);

class DocumentRegenerationTaskProcessor {
  static dependencies = [DocumentService];

  documentService: DocumentService;

  constructor(documentService: DocumentService) {
    this.documentService = documentService;
  }

  async process(task: DbTask, ctx: TaskContext) {
    const { documentId } = task.taskParams;

    if (ctx.cancellationRequested) {
      throw new Error('Cancellation requested');
    }

    logger.info(`Regenerating document with id ${documentId}`);
    await this.documentService.regenerateDocument(documentId);
  }
}

export default DocumentRegenerationTaskProcessor;
