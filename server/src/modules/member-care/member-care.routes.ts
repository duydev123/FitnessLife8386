import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { memberCareController } from './member-care.controller.js';
import {
  careListsQuerySchema,
  ptPerformanceQuerySchema,
  toggleServiceBodySchema,
} from './member-care.schema.js';

export const memberCareRouter = Router();

memberCareRouter.use(requireAuth, requireBranchScope('branchId'));
memberCareRouter.patch(
  '/services/toggle',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ body: toggleServiceBodySchema }),
  memberCareController.toggleService,
);
memberCareRouter.get(
  '/services',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ query: careListsQuerySchema }),
  memberCareController.services,
);
memberCareRouter.get(
  '/lists',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ query: careListsQuerySchema }),
  memberCareController.careLists,
);
memberCareRouter.get(
  '/pt-performance',
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ query: ptPerformanceQuerySchema }),
  memberCareController.ptPerformance,
);
