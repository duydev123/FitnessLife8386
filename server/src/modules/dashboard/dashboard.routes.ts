import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { dashboardController } from './dashboard.controller.js';
import { overviewQuerySchema } from './dashboard.schema.js';

export const dashboardRouter = Router();

dashboardRouter.use(
  requireAuth,
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  requireBranchScope('branchId'),
);
dashboardRouter.get(
  '/overview',
  validateRequest({ query: overviewQuerySchema }),
  dashboardController.overview,
);
