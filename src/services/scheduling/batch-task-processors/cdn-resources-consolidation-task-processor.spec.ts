import { assert, createSandbox } from 'sinon';
import RoomService from '../../room-service.ts';
import UserService from '../../user-service.ts';
import uniqueId from '../../../utils/unique-id.ts';
import SettingService from '../../setting-service.ts';
import DocumentService from '../../document-service.ts';
import DocumentCategoryService from '../../document-category-service.ts';
import { CDN_RESOURCES_CONSOLIDATION_TYPE } from '../../../domain/constants.ts';
import { setupTestEnvironment, destroyTestEnvironment } from '../../../test-helper.ts';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import CdnResourcesConsolidationTaskProcessor from './cdn-resources-consolidation-task-processor.ts';

describe('CdnResourcesConsolidationTaskProcessor', () => {
  let container;
  let roomService;
  let userService;
  let settingService;
  let documentService;
  let documentCategoryService;
  const sandbox = createSandbox();

  let sut;

  beforeAll(async () => {
    container = await setupTestEnvironment();
    roomService = container.get(RoomService);
    userService = container.get(UserService);
    settingService = container.get(SettingService);
    documentService = container.get(DocumentService);
    documentCategoryService = container.get(DocumentCategoryService);
    sut = container.get(CdnResourcesConsolidationTaskProcessor);
  });

  afterAll(async () => {
    await destroyTestEnvironment(container);
  });

  beforeEach(() => {
    sandbox.stub(roomService, 'consolidateCdnResources');
    sandbox.stub(userService, 'consolidateCdnResources');
    sandbox.stub(settingService, 'consolidateCdnResources');
    sandbox.stub(documentService, 'consolidateCdnResources');
    sandbox.stub(documentCategoryService, 'consolidateCdnResources');
  });

  afterEach(() => {
    sandbox.restore();
  });

  describe('process', () => {
    describe('when the entity type is document', () => {
      it('should call consolidateCdnResources on documentService', async () => {
        const entityId = uniqueId.create();
        await sut.process({ taskParams: { type: CDN_RESOURCES_CONSOLIDATION_TYPE.document, entityId } }, {});
        assert.calledWith(documentService.consolidateCdnResources, entityId);
      });
    });

    describe('when the entity type is document-category', () => {
      it('should call consolidateCdnResources on documentCategoryService', async () => {
        const entityId = uniqueId.create();
        await sut.process({ taskParams: { type: CDN_RESOURCES_CONSOLIDATION_TYPE.documentCategory, entityId } }, {});
        assert.calledWith(documentCategoryService.consolidateCdnResources, entityId);
      });
    });

    describe('when the entity type is room', () => {
      it('should call consolidateCdnResources on roomService', async () => {
        const entityId = uniqueId.create();
        await sut.process({ taskParams: { type: CDN_RESOURCES_CONSOLIDATION_TYPE.room, entityId } }, {});
        assert.calledWith(roomService.consolidateCdnResources, entityId);
      });
    });

    describe('when the entity type is user', () => {
      it('should call consolidateCdnResources on userService', async () => {
        const entityId = uniqueId.create();
        await sut.process({ taskParams: { type: CDN_RESOURCES_CONSOLIDATION_TYPE.user, entityId } }, {});
        assert.calledWith(userService.consolidateCdnResources, entityId);
      });
    });

    describe('when the entity type is setting', () => {
      it('should call consolidateCdnResources on settingService', async () => {
        const entityId = uniqueId.create();
        await sut.process({ taskParams: { type: CDN_RESOURCES_CONSOLIDATION_TYPE.setting, entityId } }, {});
        assert.calledWith(settingService.consolidateCdnResources, entityId);
      });
    });

    describe('when cancellation is requested', () => {
      const entityId = uniqueId.create();

      it('should throw an error', async () => {
        await expect(() => sut.process({ taskParams: { entityId } }, { cancellationRequested: true })).rejects.toThrow(
          Error
        );
      });

      it('should not call consolidateCdnResources', async () => {
        try {
          await sut.process({ taskParams: { entityId } }, { cancellationRequested: true });
          assert.fail('This code should not have been reached');
        } catch {
          assert.notCalled(documentService.consolidateCdnResources);
        }
      });
    });
  });
});
