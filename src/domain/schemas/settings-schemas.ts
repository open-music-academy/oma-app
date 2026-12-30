import * as z from 'zod';
import { SUPPORTED_UI_LANGUAGES } from '../../resources/ui-language.ts';

export const saveSettingsBodySchema = z.strictObject({
  settings: z.looseObject({})
});

export const getPluginHelpTextParamsSchema = z.strictObject({
  pluginType: z.string().min(1)
});

export const getPluginHelpTextQuerySchema = z.strictObject({
  language: z.enum(SUPPORTED_UI_LANGUAGES)
});
