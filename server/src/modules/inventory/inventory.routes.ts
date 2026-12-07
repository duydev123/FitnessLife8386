import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { ROLES } from '../../types/roles.js';
import { notImplementedHandler } from '../../utils/notImplemented.js';

export const inventoryRouter = Router();

inventoryRouter.use(requireAuth, requireBranchScope('branchId'));
inventoryRouter.get('/products', notImplementedHandler('inventory'));
inventoryRouter.get(
  '/stock/:branchId',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  notImplementedHandler('inventory'),
);
inventoryRouter.post(
  '/transfers',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  notImplementedHandler('inventory'),
);

