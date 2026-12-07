import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { ROLES } from '../../types/roles.js';
import { notImplementedHandler } from '../../utils/notImplemented.js';

export const membershipsRouter = Router();

membershipsRouter.use(requireAuth);
membershipsRouter.get('/packages', notImplementedHandler('memberships'));
membershipsRouter.post(
  '/packages',
  requireRole(ROLES.HEADQUARTERS),
  notImplementedHandler('memberships'),
);
membershipsRouter.get('/subscriptions', notImplementedHandler('memberships'));

