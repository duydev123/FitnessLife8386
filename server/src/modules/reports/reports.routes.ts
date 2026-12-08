import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { reportsController } from './reports.controller.js';
import {
  branchOverviewParamSchema,
  monthlyCheckinsQuerySchema,
  monthlyRevenueQuerySchema,
} from './reports.schema.js';

export const reportsRouter = Router();

reportsRouter.use(
  requireAuth,
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  requireBranchScope('branchId'),
);

reportsRouter.get(
  '/checkins/monthly',
  validateRequest(monthlyCheckinsQuerySchema),
  asyncHandler(reportsController.getMonthlyCheckins),
);

reportsRouter.get(
  '/revenue/monthly',
  validateRequest(monthlyRevenueQuerySchema),
  asyncHandler(reportsController.getMonthlyRevenue),
);

reportsRouter.get(
  '/branches/:branchId/overview',
  validateRequest(branchOverviewParamSchema),
  requireBranchScope('branchId'),
  asyncHandler(reportsController.getBranchOverview),
);

reportsRouter.get(
  '/hq/overview',
  requireRole(ROLES.HEADQUARTERS),
  asyncHandler(reportsController.getHqOverview),
);

reportsRouter.post(
  '/refresh',
  requireRole(ROLES.HEADQUARTERS),
  asyncHandler(reportsController.refreshMaterializedViews),
);
