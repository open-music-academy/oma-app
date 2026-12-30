import * as z from 'zod';
import { DASHBOARD_TAB_KEY } from '../constants.ts';

export const getDashboardPageQuerySchema = z.strictObject({
  tab: z.enum(DASHBOARD_TAB_KEY).optional()
});
