import { reportQuerySchema } from '@preppal/shared';
import { Hono } from 'hono';
import type { AppEnv } from '../../env';
import { validate } from '../../lib/validate';
import { salesReport } from '../../services/reports';

/** Sales reports. Owner and staff (the admin router already excludes riders). */
export const adminReportRoutes = new Hono<AppEnv>().get(
  '/reports/sales',
  validate('query', reportQuerySchema),
  async (c) => {
    const { from, to } = c.req.valid('query');
    c.header('Cache-Control', 'no-store');
    return c.json(await salesReport(c.get('db'), from, to));
  },
);
