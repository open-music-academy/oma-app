import type { DbTask } from '../../../stores/task-store.ts';
import type { TaskContext } from '../job-types.ts';
import Logger from '../../../common/logger.ts';
import RoomService from '../../room-service.ts';
import UserService from '../../user-service.ts';
import SettingService from '../../setting-service.ts';
import DocumentService from '../../document-service.ts';
import DocumentCategoryService from '../../document-category-service.ts';
import { CDN_RESOURCES_CONSOLIDATION_TYPE } from '../../../domain/constants.ts';

const logger = new Logger(import.meta.url);

class CdnResourcesConsolidationTaskProcessor {
  static dependencies = [DocumentService, DocumentCategoryService, RoomService, UserService, SettingService];

  documentService: DocumentService;
  documentCategoryService: DocumentCategoryService;
  roomService: RoomService;
  userService: UserService;
  settingService: SettingService;

  constructor(
    documentService: DocumentService,
    documentCategoryService: DocumentCategoryService,
    roomService: RoomService,
    userService: UserService,
    settingService: SettingService
  ) {
    this.documentService = documentService;
    this.documentCategoryService = documentCategoryService;
    this.roomService = roomService;
    this.userService = userService;
    this.settingService = settingService;
  }

  async process(task: DbTask, ctx: TaskContext) {
    const { type, entityId } = task.taskParams;

    if (ctx.cancellationRequested) {
      throw new Error('Cancellation requested');
    }

    switch (type) {
      case CDN_RESOURCES_CONSOLIDATION_TYPE.document:
        logger.info(`Consolidating CDN resources for document with id ${entityId}`);
        await this.documentService.consolidateCdnResources(entityId);
        break;
      case CDN_RESOURCES_CONSOLIDATION_TYPE.documentCategory:
        logger.info(`Consolidating CDN resources for document category with id ${entityId}`);
        await this.documentCategoryService.consolidateCdnResources(entityId);
        break;
      case CDN_RESOURCES_CONSOLIDATION_TYPE.room:
        logger.info(`Consolidating CDN resources for room with id ${entityId}`);
        await this.roomService.consolidateCdnResources(entityId);
        break;
      case CDN_RESOURCES_CONSOLIDATION_TYPE.user:
        logger.info(`Consolidating CDN resources for user with id ${entityId}`);
        await this.userService.consolidateCdnResources(entityId);
        break;
      case CDN_RESOURCES_CONSOLIDATION_TYPE.setting:
        logger.info(`Consolidating CDN resources for setting with id ${entityId}`);
        await this.settingService.consolidateCdnResources(entityId);
        break;
      default:
        throw new Error(`Invalid CDN resources consolidation type '${type}'`);
    }
  }
}

export default CdnResourcesConsolidationTaskProcessor;
