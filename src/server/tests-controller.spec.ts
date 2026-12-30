import type { Router } from 'express';
import { type Stubbed, partial } from '../test-types.ts';
import type PageRenderer from './page-renderer.tsx';
import type RoomService from '../services/room-service.ts';
import { createSandbox } from 'sinon';
import { PAGE_NAME } from '../domain/page-name.ts';
import TestsController from './tests-controller.ts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('tests-controller', () => {
  const sandbox = createSandbox();

  let pageRenderer: Stubbed<PageRenderer>;
  let roomService: Stubbed<RoomService>;
  let router: Stubbed<Router>;
  let sut: TestsController;

  beforeEach(() => {
    pageRenderer = { sendPage: sandbox.stub() } as unknown as Stubbed<PageRenderer>;
    roomService = { getRoomsOwnedByUser: sandbox.stub().resolves([]) } as unknown as Stubbed<RoomService>;
    router = partial({ get: sandbox.stub() });
    sut = new TestsController(pageRenderer, roomService, partial({}));
  });

  afterEach(() => {
    sandbox.restore();
    vi.unstubAllEnvs();
  });

  describe('in development', () => {
    beforeEach(() => {
      vi.stubEnv('NODE_ENV', 'development');
    });

    it('serves the tests page behind a permission check', async () => {
      sut.registerPages(router);

      expect(router.get.callCount).toBe(1);
      const [path, permissionMiddleware, handler] = router.get.firstCall.args;
      expect(path).toBe('/tests');
      expect(permissionMiddleware).toBeTypeOf('function');

      const req = { user: { _id: 'user-1' } };
      const res = {};
      await handler(req, res);
      expect(pageRenderer.sendPage.firstCall.args).toEqual([
        req,
        res,
        PAGE_NAME.tests,
        { room: null, roomMediaContext: null }
      ]);
    });
  });

  describe('in production', () => {
    beforeEach(() => {
      vi.stubEnv('NODE_ENV', 'production');
    });

    it('does not serve the tests page', () => {
      sut.registerPages(router);
      expect(router.get.callCount).toBe(0);
    });
  });
});
