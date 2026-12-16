import * as z from 'zod';

export const saveSettingsBodySchema = z.strictObject({
  settings: z.looseObject({})
});
