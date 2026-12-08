import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { notImplementedHandler } from '../../utils/notImplemented.js';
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

inventoryRouter.get('/products', notImplementedHandler('inventory'));

inventoryRouter.get(
  '/summary',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ query: inventorySummaryQuerySchema }),
  asyncHandler(inventoryController.getSummary),
);

inventoryRouter.get(
  '/stock',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ query: listStockQuerySchema }),
  asyncHandler(inventoryController.listStock),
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
  '/transfers',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ query: stockQuerySchema }),
  inventoryController.transfers,
);
inventoryRouter.get(
  '/stock/:branchId',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ params: stockParamsSchema }),
  inventoryController.stock,
);

inventoryRouter.patch(
  '/stock/:productId/threshold',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ params: updateThresholdParamsSchema, body: updateThresholdBodySchema }),
  asyncHandler(inventoryController.updateThreshold),
);

inventoryRouter.get(
  '/transfers',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ query: listTransfersQuerySchema }),
  asyncHandler(inventoryController.listTransfers),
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

inventoryRouter.patch(
  '/transfers/:transferId/dispatch',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ params: transferIdParamsSchema }),
  asyncHandler(inventoryController.dispatchTransfer),
);

inventoryRouter.patch(
  '/transfers/:transferId/receive',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ params: transferIdParamsSchema }),
  asyncHandler(inventoryController.receiveTransfer),
);

inventoryRouter.patch(
  '/transfers/:transferId/cancel',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ params: transferIdParamsSchema, body: cancelTransferBodySchema }),
  asyncHandler(inventoryController.cancelTransfer),
);
