import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { ROLES } from '../../types/roles.js';
import { notImplementedHandler } from '../../utils/notImplemented.js';

export const checkinRouter = Router();

checkinRouter.use(requireAuth, requireBranchScope('branchId'));
checkinRouter.post(
  '/',
  requireRole(ROLES.KIOSK, ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER),
  notImplementedHandler('checkin'),
);
checkinRouter.post(
  '/checkout',
  requireRole(ROLES.KIOSK, ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER),
  notImplementedHandler('checkin'),
);
checkinRouter.get('/occupancy/:branchId', notImplementedHandler('checkin'));

