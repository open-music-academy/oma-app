import type { z } from 'zod';
import type { Request, Response, Router } from 'express';
import express from 'express';
import httpErrors from 'http-errors';
import permissions from '../domain/permissions.ts';
import SettingService from '../services/setting-service.ts';
import { getPageSettings } from '../domain/page-settings.ts';
import { validateBody, validateParams, validateQuery } from '../domain/validation-middleware.ts';
import needsPermission from '../domain/needs-permission-middleware.ts';
import {
  getPluginHelpTextParamsSchema,
  getPluginHelpTextQuerySchema,
  saveSettingsBodySchema
} from '../domain/schemas/settings-schemas.ts';

const { NotFound } = httpErrors;

const jsonParser = express.json();

class SettingsController {
  static dependencies = [SettingService];

  settingService: SettingService;

  constructor(settingService: SettingService) {
    this.settingService = settingService;
  }

  async handleGetSettings(_req: Request, res: Response) {
    const settings = await this.settingService.getAllSettings();
    return res.send({ settings });
  }

  async handleGetPluginHelpText(req: Request<z.infer<typeof getPluginHelpTextParamsSchema>>, res: Response) {
    const { pluginType } = req.params;
    const { language } = req.query as unknown as z.infer<typeof getPluginHelpTextQuerySchema>;
    const helpText = await this.settingService.getPluginHelpText({ pluginType, language });
    if (!helpText) {
      throw new NotFound();
    }

    return res.send({ helpText });
  }

  async handlePostSettings(req: Request<unknown, unknown, z.infer<typeof saveSettingsBodySchema>>, res: Response) {
    const { settings } = req.body;
    await this.settingService.saveSettings(settings);
    return res.send({ settings });
  }

  registerMiddleware(router: Router) {
    router.use(async (req, _res, next) => {
      try {
        req.settings = getPageSettings(await this.settingService.getAllSettings());
        next();
      } catch (error) {
        next(error);
      }
    });
  }

  registerApi(router: Router) {
    router.get('/api/v1/settings', needsPermission(permissions.MANAGE_SETUP), (req, res) =>
      this.handleGetSettings(req, res)
    );
    router.get(
      '/api/v1/settings/plugin-help-texts/:pluginType',
      validateParams(getPluginHelpTextParamsSchema),
      validateQuery(getPluginHelpTextQuerySchema),
      (req, res) => this.handleGetPluginHelpText(req, res)
    );
    router.post(
      '/api/v1/settings',
      needsPermission(permissions.MANAGE_SETUP),
      jsonParser,
      validateBody(saveSettingsBodySchema),
      (req, res) => this.handlePostSettings(req, res)
    );
  }
}

export default SettingsController;
