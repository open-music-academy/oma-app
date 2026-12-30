import { type Stubbed, type TestRequest, partial } from '../test-types.ts';
import type SettingService from '../services/setting-service.ts';
import type { Request, Response, Router } from 'express';
import type { MockResponse } from 'node-mocks-http';
import type { DbUser } from '../domain/schemas/user-schemas.ts';
import httpMocks from 'node-mocks-http';
import { EventEmitter } from 'node:events';
import uniqueId from '../utils/unique-id.ts';
import { assert, createSandbox } from 'sinon';
import SettingsController from './settings-controller.ts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('settings-controller', () => {
  const sandbox = createSandbox();

  let settingsService: Stubbed<SettingService>;

  let user: DbUser;
  let req: TestRequest;
  let res: MockResponse<Response>;
  let sut: SettingsController;

  beforeEach(() => {
    settingsService = partial({
      getAllSettings: sandbox.stub(),
      getPluginHelpText: sandbox.stub(),
      saveSettings: sandbox.stub()
    });

    user = { _id: uniqueId.create() } as DbUser;

    sut = new SettingsController(settingsService);
  });

  afterEach(() => {
    sandbox.restore();
  });

  describe('handleGetSettings', () => {
    const settings = { settingsKey: 'some value' };
    beforeEach(
      () =>
        new Promise((resolve, reject) => {
          settingsService.getAllSettings.resolves(settings);

          req = httpMocks.createRequest({
            user,
            protocol: 'https',
            headers: { host: 'educandu.dev' }
          });

          res = httpMocks.createResponse({ eventEmitter: EventEmitter });
          res.on('end', resolve);

          sut.handleGetSettings(req, res).catch(reject);
        })
    );

    it('should call getAllSettings', () => {
      assert.calledOnce(settingsService.getAllSettings);
    });

    it('should return the loaded settings', () => {
      expect(res._getData()).toStrictEqual({ settings });
    });
  });

  describe('handleGetPluginHelpText', () => {
    beforeEach(() => {
      req = httpMocks.createRequest({ params: { pluginType: 'markdown' }, query: { language: 'de' } });
      res = httpMocks.createResponse({ eventEmitter: EventEmitter });
    });

    it('should return the help text of the plugin in the language', async () => {
      settingsService.getPluginHelpText.withArgs({ pluginType: 'markdown', language: 'de' }).resolves('Hilfe');
      await sut.handleGetPluginHelpText(req, res);
      expect(res._getData()).toStrictEqual({ helpText: 'Hilfe' });
    });

    it('should fail with status 404 when the plugin has no help text', async () => {
      settingsService.getPluginHelpText.resolves(null);
      await expect(sut.handleGetPluginHelpText(req, res)).rejects.toMatchObject({ status: 404 });
    });
  });

  describe('registerMiddleware', () => {
    it('should give pages the settings without the help texts of the plugins', async () => {
      const pluginsHelpTexts = { markdown: { en: 'Help', de: '' } };
      settingsService.getAllSettings.resolves({ settingsKey: 'some value', pluginsHelpTexts });
      const router = { use: vi.fn() };
      sut.registerMiddleware(router as unknown as Router);
      req = {} as unknown as TestRequest;
      await new Promise(resolve => {
        router.use.mock.calls[0][0](req, null, resolve);
      });
      expect(req.settings).toStrictEqual({
        settingsKey: 'some value',
        pluginsHelpLanguages: { markdown: ['en'] }
      });
    });
  });

  describe('handlePostSettings', () => {
    const settings = { settingsKey: 'some value' };
    beforeEach(
      () =>
        new Promise((resolve, reject) => {
          settingsService.getAllSettings.resolves(settings);

          req = httpMocks.createRequest({
            user,
            protocol: 'https',
            headers: { host: 'educandu.dev' },
            body: { settings }
          });

          res = httpMocks.createResponse({ eventEmitter: EventEmitter });
          res.on('end', resolve);

          sut.handlePostSettings(req, res).catch(reject);
        })
    );

    it('should call saveSettings', () => {
      assert.calledWith(settingsService.saveSettings, settings);
    });

    it('should return the saved settings', () => {
      expect(res._getData()).toStrictEqual({ settings });
    });
  });
});
