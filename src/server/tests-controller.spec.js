import { createSandbox } from 'sinon';
import { PAGE_NAME } from '../domain/page-name.js';
import TestsController from './tests-controller.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('tests-controller', () => {
  const sandbox = createSandbox();

  let pageRenderer;
  let roomService;
  let router;
  let sut;

  beforeEach(() => {
    pageRenderer = { sendPage: sandbox.stub() };
    roomService = { getRoomsOwnedByUser: sandbox.stub().resolves([]) };
    router = { get: sandbox.stub(), post: sandbox.stub() };
    sut = new TestsController(pageRenderer, {}, roomService, {}, {});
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

    it('serves the API behind a permission check', () => {
      sut.registerApi(router);

      expect(router.post.callCount).toBe(1);
      const [path, permissionMiddleware] = router.post.firstCall.args;
      expect(path).toBe('/api/v1/tests/create-document-requests/:year');
      expect(permissionMiddleware).toBeTypeOf('function');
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

    it('does not serve the API', () => {
      sut.registerApi(router);
      expect(router.post.callCount).toBe(0);
    });
  });
});
