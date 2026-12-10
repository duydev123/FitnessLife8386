import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { kioskRateLimit } from '../../middleware/kioskRateLimit.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { checkinController } from './checkin.controller.js';
import {
  checkinBodySchema,
  checkinHistoryQuerySchema,
  checkoutBodySchema,
  occupancyParamSchema,
} from './checkin.schema.js';

export const checkinRouter = Router();

checkinRouter.use(requireAuth, requireBranchScope('branchId'));

checkinRouter.post(
  '/',
  requireRole(ROLES.KIOSK, ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER),
  kioskRateLimit,
  validateRequest(checkinBodySchema),
  asyncHandler(checkinController.checkIn),
);

checkinRouter.post(
  '/checkout',
  requireRole(ROLES.KIOSK, ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER),
  kioskRateLimit,
  validateRequest(checkoutBodySchema),
  asyncHandler(checkinController.checkOut),
);

checkinRouter.get(
  '/occupancy/:branchId',
  requireRole(ROLES.KIOSK, ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest(occupancyParamSchema),
  requireBranchScope('branchId'),
  asyncHandler(checkinController.getOccupancy),
);

checkinRouter.get(
  '/history',
  requireRole(ROLES.KIOSK, ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest(checkinHistoryQuerySchema),
  asyncHandler(checkinController.getHistory),
);
