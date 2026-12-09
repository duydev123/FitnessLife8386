import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { reportsController } from './reports.controller.js';
import {
  branchOverviewCheckinsQuerySchema,
  branchOverviewQuerySchema,
  monthlyReportQuerySchema,
} from './reports.schema.js';

export const reportsRouter = Router();

reportsRouter.use(
  requireAuth,
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  requireBranchScope('branchId'),
);

reportsRouter.get(
  '/branch-overview',
  validateRequest({ query: branchOverviewQuerySchema }),
  asyncHandler(reportsController.getBranchOverview),
);

reportsRouter.get(
  '/branch-overview/checkins',
  validateRequest({ query: branchOverviewCheckinsQuerySchema }),
  asyncHandler(reportsController.getTodayCheckins),
);

reportsRouter.get(
  '/checkins/monthly',
  validateRequest({ query: monthlyReportQuerySchema }),
  asyncHandler(reportsController.getMonthlyCheckins),
);

reportsRouter.get(
  '/revenue/monthly',
  validateRequest({ query: monthlyReportQuerySchema }),
  asyncHandler(reportsController.getMonthlyRevenue),
);
