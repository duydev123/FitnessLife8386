import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { notImplementedHandler } from '../../utils/notImplemented.js';
import { hqController } from '../hq/hq.controller.js';
import {
  createPackageBodySchema,
  hqPackagesListQuerySchema,
  packageIdParamSchema,
  tierIdParamSchema,
  updatePackageBodySchema,
  updateTierBodySchema,
} from '../hq/hq.schema.js';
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

membershipsRouter.get(
  '/packages',
  requireRole(ROLES.MEMBER, ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ query: hqPackagesListQuerySchema }),
  asyncHandler(hqController.listPackages),
);
membershipsRouter.get(
  '/packages/:packageId',
  requireRole(ROLES.MEMBER, ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ params: packageIdParamSchema }),
  asyncHandler(hqController.getPackage),
);
membershipsRouter.post(
  '/packages',
  requireRole(ROLES.HEADQUARTERS),
  validateRequest({ body: createPackageBodySchema }),
  asyncHandler(hqController.createPackage),
);
membershipsRouter.patch(
  '/packages/:packageId',
  requireRole(ROLES.HEADQUARTERS),
  validateRequest({ params: packageIdParamSchema, body: updatePackageBodySchema }),
  asyncHandler(hqController.updatePackage),
);
membershipsRouter.delete(
  '/packages/:packageId',
  requireRole(ROLES.HEADQUARTERS),
  validateRequest({ params: packageIdParamSchema }),
  asyncHandler(hqController.deletePackage),
);

membershipsRouter.get(
  '/tiers',
  requireRole(ROLES.MEMBER, ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  asyncHandler(hqController.listTiers),
);
membershipsRouter.patch(
  '/tiers/:tierId',
  requireRole(ROLES.HEADQUARTERS),
  validateRequest({ params: tierIdParamSchema, body: updateTierBodySchema }),
  asyncHandler(hqController.updateTier),
);

membershipsRouter.get(
  '/subscriptions',
  requireRole(ROLES.MEMBER, ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  notImplementedHandler('memberships'),
);
