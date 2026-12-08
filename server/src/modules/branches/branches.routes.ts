import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { notImplementedHandler } from '../../utils/notImplemented.js';
import { branchesController } from './branches.controller.js';
import { branchIdParamSchema, listBranchesQuerySchema } from './branches.schema.js';

export const branchesRouter = Router();

branchesRouter.use(requireAuth);
branchesRouter.get(
  '/',
  validateRequest(listBranchesQuerySchema),
  asyncHandler(branchesController.list),
);
branchesRouter.get(
  '/:branchId',
  validateRequest(branchIdParamSchema),
  requireBranchScope('branchId'),
  asyncHandler(branchesController.getById),
);
branchesRouter.post(
  '/',
  requireRole(ROLES.HEADQUARTERS),
  notImplementedHandler('branches'),
);
