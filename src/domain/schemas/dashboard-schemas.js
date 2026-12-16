import * as z from 'zod';
import { DASHBOARD_TAB_KEY } from '../constants.js';

export const getDashboardPageQuerySchema = z.strictObject({
  tab: z.enum(DASHBOARD_TAB_KEY).optional()
});
