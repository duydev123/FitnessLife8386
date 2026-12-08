import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { notImplementedHandler } from '../../utils/notImplemented.js';
import { membershipsController } from './memberships.controller.js';
import { posCatalogQuerySchema, posCheckoutBodySchema } from './memberships.schema.js';

export const membershipsRouter = Router();

membershipsRouter.use(requireAuth);

membershipsRouter.get(
  '/pos-catalog',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  requireBranchScope('branchId'),
  validateRequest({ query: posCatalogQuerySchema }),
  asyncHandler(membershipsController.getPosCatalog),
);

membershipsRouter.post(
  '/pos-checkout',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER),
  requireBranchScope('branchId'),
  validateRequest({ body: posCheckoutBodySchema }),
  asyncHandler(membershipsController.posCheckout),
);

membershipsRouter.get('/packages', notImplementedHandler('memberships'));
membershipsRouter.post(
  '/packages',
  requireRole(ROLES.HEADQUARTERS),
  notImplementedHandler('memberships'),
);
membershipsRouter.get('/subscriptions', notImplementedHandler('memberships'));
