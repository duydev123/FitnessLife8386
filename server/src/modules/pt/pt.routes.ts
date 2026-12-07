import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { ROLES } from '../../types/roles.js';
import { notImplementedHandler } from '../../utils/notImplemented.js';

export const ptRouter = Router();

ptRouter.use(requireAuth, requireBranchScope('branchId'));
ptRouter.get('/schedules', notImplementedHandler('pt'));
ptRouter.post(
  '/schedules',
  requireRole(ROLES.PERSONAL_TRAINER, ROLES.BRANCH_MANAGER),
  notImplementedHandler('pt'),
);
ptRouter.get('/appointments', notImplementedHandler('pt'));
ptRouter.post(
  '/appointments',
  requireRole(ROLES.MEMBER, ROLES.FRONT_DESK, ROLES.PERSONAL_TRAINER),
  notImplementedHandler('pt'),
);

