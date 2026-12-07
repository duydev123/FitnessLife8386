import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { ROLES } from '../../types/roles.js';
import { notImplementedHandler } from '../../utils/notImplemented.js';

export const reportsRouter = Router();

reportsRouter.use(
  requireAuth,
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  requireBranchScope('branchId'),
);
reportsRouter.get('/checkins/monthly', notImplementedHandler('reports'));
reportsRouter.get('/revenue/monthly', notImplementedHandler('reports'));

