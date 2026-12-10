import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { hqController } from '../hq/hq.controller.js';
import {
  createProductBodySchema,
  hqProductsListQuerySchema,
  productIdParamSchema,
  updateProductBodySchema,
} from '../hq/hq.schema.js';
import { inventoryController } from './inventory.controller.js';
import {
  reviewTransferBodySchema,
  reviewTransferParamsSchema,
  stockParamsSchema,
  stockQuerySchema,
  transferBodySchema,
} from './inventory.schema.js';

export const inventoryRouter = Router();

inventoryRouter.use(requireAuth, requireBranchScope('branchId'));

inventoryRouter.get(
  '/products',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ query: hqProductsListQuerySchema }),
  asyncHandler(hqController.listProducts),
);
inventoryRouter.get(
  '/products/:productId',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ params: productIdParamSchema }),
  asyncHandler(hqController.getProduct),
);
inventoryRouter.post(
  '/products',
  requireRole(ROLES.HEADQUARTERS),
  validateRequest({ body: createProductBodySchema }),
  asyncHandler(hqController.createProduct),
);
inventoryRouter.patch(
  '/products/:productId',
  requireRole(ROLES.HEADQUARTERS),
  validateRequest({ params: productIdParamSchema, body: updateProductBodySchema }),
  asyncHandler(hqController.updateProduct),
);
inventoryRouter.delete(
  '/products/:productId',
  requireRole(ROLES.HEADQUARTERS),
  validateRequest({ params: productIdParamSchema }),
  asyncHandler(hqController.deleteProduct),
);

inventoryRouter.get(
  '/branches',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  inventoryController.branches,
);

inventoryRouter.get(
  '/stock',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ query: stockQuerySchema }),
  inventoryController.stock,
);

inventoryRouter.get(
  '/stock/:branchId',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ params: stockParamsSchema }),
  inventoryController.stock,
);

inventoryRouter.get(
  '/transfers',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ query: stockQuerySchema }),
  inventoryController.transfers,
);

inventoryRouter.post(
  '/transfers',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  requireBranchScope('fromBranchId'),
  validateRequest({ body: transferBodySchema }),
  inventoryController.createTransfer,
);

inventoryRouter.post(
  '/transfers/:id/review',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  requireBranchScope('branchId'),
  validateRequest({ params: reviewTransferParamsSchema, body: reviewTransferBodySchema }),
  inventoryController.reviewTransfer,
);
