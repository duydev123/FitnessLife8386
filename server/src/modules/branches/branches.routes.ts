import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { ROLES } from '../../types/roles.js';
import { notImplementedHandler } from '../../utils/notImplemented.js';

export const branchesRouter = Router();

branchesRouter.use(requireAuth);
branchesRouter.get('/', notImplementedHandler('branches'));
branchesRouter.get(
  '/:branchId',
  requireBranchScope('branchId'),
  notImplementedHandler('branches'),
);
branchesRouter.post(
  '/',
  requireRole(ROLES.HEADQUARTERS),
  notImplementedHandler('branches'),
);

