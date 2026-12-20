import { createSandbox } from 'sinon';
import { PAGE_NAME } from '../domain/page-name.js';
import UiSampleController from './ui-sample-controller.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('ui-sample-controller', () => {
  const sandbox = createSandbox();

  let pageRenderer;
  let router;
  let sut;

  beforeEach(() => {
    pageRenderer = { sendPage: sandbox.stub() };
    router = { get: sandbox.stub() };
    sut = new UiSampleController(pageRenderer);
  });

  afterEach(() => {
    sandbox.restore();
    vi.unstubAllEnvs();
  });

  it('serves the sample page in development', () => {
    vi.stubEnv('NODE_ENV', 'development');
    sut.registerPages(router);

    expect(router.get.callCount).toBe(1);
    const [path, handler] = router.get.firstCall.args;
    const req = {};
    const res = {};
    handler(req, res);

    expect(path).toBe('/ui-sample');
    expect(pageRenderer.sendPage.firstCall.args).toEqual([req, res, PAGE_NAME.uiSample]);
  });

  it('does not serve the sample page in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    sut.registerPages(router);

    expect(router.get.callCount).toBe(0);
  });
});
