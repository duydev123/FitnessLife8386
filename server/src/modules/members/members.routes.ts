import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { membersController } from './members.controller.js';
import {
  createMemberBodySchema,
  listMembersQuerySchema,
  memberIdParamsSchema,
  updateMemberBodySchema,
} from './members.schema.js';

export const membersRouter = Router();

membersRouter.use(requireAuth);

membersRouter.get(
  '/',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS, ROLES.PERSONAL_TRAINER),
  validateRequest({ query: listMembersQuerySchema }),
  asyncHandler(membersController.listMembers),
);

membersRouter.post(
  '/',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER),
  validateRequest({ body: createMemberBodySchema }),
  asyncHandler(membersController.createMember),
);

membersRouter.get(
  '/:memberId',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS, ROLES.PERSONAL_TRAINER),
  validateRequest({ params: memberIdParamsSchema }),
  asyncHandler(membersController.getMemberDetail),
);

membersRouter.patch(
  '/:memberId',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER),
  validateRequest({ params: memberIdParamsSchema, body: updateMemberBodySchema }),
  asyncHandler(membersController.updateMember),
);
