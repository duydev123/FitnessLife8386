import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { ROLES } from '../../types/roles.js';
import { notImplementedHandler } from '../../utils/notImplemented.js';

export const membersRouter = Router();

membersRouter.use(requireAuth);
membersRouter.get(
  '/',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  notImplementedHandler('members'),
);
membersRouter.post(
  '/',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER),
  notImplementedHandler('members'),
);
membersRouter.get('/:memberId', notImplementedHandler('members'));

