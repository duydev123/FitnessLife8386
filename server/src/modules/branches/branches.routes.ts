import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { hqController } from '../hq/hq.controller.js';
import {
  branchIdParamSchema,
  createBranchBodySchema,
  updateBranchBodySchema,
} from '../hq/hq.schema.js';
import { branchesController } from './branches.controller.js';
import {
  branchServicesQuerySchema,
  expiringMembersQuerySchema,
  inactiveMembersQuerySchema,
  operationsSummaryQuerySchema,
  trainerHistoryParamsSchema,
  trainersPerformanceQuerySchema,
  updateBranchServiceBodySchema,
  updateBranchServiceParamsSchema,
} from './branches.schema.js';

export const branchesRouter = Router();

branchesRouter.use(requireAuth);

// Branch Operations & Member Care endpoints
branchesRouter.get(
  '/operations/summary',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  requireBranchScope('branchId'),
  validateRequest({ query: operationsSummaryQuerySchema }),
  asyncHandler(branchesController.getOperationsSummary),
);

branchesRouter.get(
  '/operations/members/expiring',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  requireBranchScope('branchId'),
  validateRequest({ query: expiringMembersQuerySchema }),
  asyncHandler(branchesController.listExpiringMembers),
);

branchesRouter.get(
  '/operations/members/inactive',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  requireBranchScope('branchId'),
  validateRequest({ query: inactiveMembersQuerySchema }),
  asyncHandler(branchesController.listInactiveMembers),
);

branchesRouter.get(
  '/operations/services',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  requireBranchScope('branchId'),
  validateRequest({ query: branchServicesQuerySchema }),
  asyncHandler(branchesController.listBranchServices),
);

branchesRouter.patch(
  '/operations/services/:packageId',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  requireBranchScope('branchId'),
  validateRequest({
    params: updateBranchServiceParamsSchema,
    body: updateBranchServiceBodySchema,
  }),
  asyncHandler(branchesController.updateBranchServiceStatus),
);

branchesRouter.get(
  '/operations/trainers',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  requireBranchScope('branchId'),
  validateRequest({ query: trainersPerformanceQuerySchema }),
  asyncHandler(branchesController.listTrainersPerformance),
);

branchesRouter.get(
  '/operations/trainers/:staffId/history',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ params: trainerHistoryParamsSchema }),
  asyncHandler(branchesController.listTrainerWorkHistory),
);

// Branch directory endpoints
branchesRouter.get('/', asyncHandler(branchesController.listBranches));
branchesRouter.get(
  '/:branchId',
  requireBranchScope('branchId'),
  asyncHandler(branchesController.getBranchById),
);
branchesRouter.post(
  '/',
  requireRole(ROLES.HEADQUARTERS),
  validateRequest({ body: createBranchBodySchema }),
  asyncHandler(hqController.createBranch),
);
branchesRouter.patch(
  '/:branchId',
  requireRole(ROLES.HEADQUARTERS),
  validateRequest({ params: branchIdParamSchema, body: updateBranchBodySchema }),
  asyncHandler(hqController.updateBranch),
);
branchesRouter.delete(
  '/:branchId',
  requireRole(ROLES.HEADQUARTERS),
  validateRequest({ params: branchIdParamSchema }),
  asyncHandler(hqController.deleteBranch),
);
