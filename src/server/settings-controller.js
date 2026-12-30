import express from 'express';
import httpErrors from 'http-errors';
import permissions from '../domain/permissions.js';
import SettingService from '../services/setting-service.js';
import { getPageSettings } from '../domain/page-settings.ts';
import { validateBody, validateParams, validateQuery } from '../domain/validation-middleware.ts';
import needsPermission from '../domain/needs-permission-middleware.js';
import {
  getPluginHelpTextParamsSchema,
  getPluginHelpTextQuerySchema,
  saveSettingsBodySchema
} from '../domain/schemas/settings-schemas.js';

const { NotFound } = httpErrors;

const jsonParser = express.json();

class SettingsController {
  static dependencies = [SettingService];

  constructor(settingService) {
    this.settingService = settingService;
  }

  async handleGetSettings(_req, res) {
    const settings = await this.settingService.getAllSettings();
    return res.send({ settings });
  }

  async handleGetPluginHelpText(req, res) {
    const { pluginType } = req.params;
    const { language } = req.query;
    const helpText = await this.settingService.getPluginHelpText({ pluginType, language });
    if (!helpText) {
      throw new NotFound();
    }

    return res.send({ helpText });
  }

  async handlePostSettings(req, res) {
    const { settings } = req.body;
    await this.settingService.saveSettings(settings);
    return res.send({ settings });
  }

  registerMiddleware(router) {
    router.use(async (req, _res, next) => {
      try {
        req.settings = getPageSettings(await this.settingService.getAllSettings());
        next();
      } catch (error) {
        next(error);
      }
    });
  }

  registerApi(app) {
    app.get('/api/v1/settings', [needsPermission(permissions.MANAGE_SETUP)], (req, res) =>
      this.handleGetSettings(req, res)
    );
    app.get(
      '/api/v1/settings/plugin-help-texts/:pluginType',
      [validateParams(getPluginHelpTextParamsSchema), validateQuery(getPluginHelpTextQuerySchema)],
      (req, res) => this.handleGetPluginHelpText(req, res)
    );
    app.post(
      '/api/v1/settings',
      [needsPermission(permissions.MANAGE_SETUP), jsonParser, validateBody(saveSettingsBodySchema)],
      (req, res) => this.handlePostSettings(req, res)
    );
  }
}

export default SettingsController;
