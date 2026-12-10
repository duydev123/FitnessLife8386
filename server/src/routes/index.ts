import { Router } from 'express';
import { checkDatabaseHealth } from '../config/database.js';
import { authRouter } from '../modules/auth/auth.routes.js';
import { branchesRouter } from '../modules/branches/branches.routes.js';
import { checkinRouter } from '../modules/checkin/checkin.routes.js';
import { dashboardRouter } from '../modules/dashboard/dashboard.routes.js';
import { inventoryRouter } from '../modules/inventory/inventory.routes.js';
import { hqRouter, staffRouter } from '../modules/hq/hq.routes.js';
import { invoicesRouter } from '../modules/invoices/invoices.routes.js';
import { memberCareRouter } from '../modules/member-care/member-care.routes.js';
import { memberPortalRouter } from '../modules/member-portal/member-portal.routes.js';
import { membersRouter } from '../modules/members/members.routes.js';
import { membershipsRouter } from '../modules/memberships/memberships.routes.js';
import { ptRouter } from '../modules/pt/pt.routes.js';
import { reportsRouter } from '../modules/reports/reports.routes.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const apiRouter = Router();

apiRouter.get(
  '/health',
  asyncHandler(async (_req, res) => {
    const db = await checkDatabaseHealth();
    res.status(200).json({
      success: true,
      data: {
        service: 'fitnesslife-server',
        status: db.connected ? 'ok' : 'degraded',
        timestamp: new Date().toISOString(),
        database: db,
      },
    });
  }),
);

apiRouter.get(
  '/ready',
  asyncHandler(async (_req, res) => {
    const db = await checkDatabaseHealth();
    if (!db.connected) {
      res.status(503).json({
        success: false,
        error: {
          code: 'DATABASE_UNAVAILABLE',
          message: 'PostgreSQL connection is not ready',
        },
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        service: 'fitnesslife-server',
        status: 'ready',
        timestamp: new Date().toISOString(),
        database: db,
      },
    });
  }),
);

apiRouter.use('/auth', authRouter);
apiRouter.use('/dashboard', dashboardRouter);
apiRouter.use('/branches', branchesRouter);
apiRouter.use('/members', membersRouter);
apiRouter.use('/memberships', membershipsRouter);
apiRouter.use('/invoices', invoicesRouter);
apiRouter.use('/checkin', checkinRouter);
apiRouter.use('/pt', ptRouter);
apiRouter.use('/inventory', inventoryRouter);
apiRouter.use('/member-care', memberCareRouter);
apiRouter.use('/member-portal', memberPortalRouter);
apiRouter.use('/reports', reportsRouter);
apiRouter.use('/hq', hqRouter);
apiRouter.use('/staff', staffRouter);
