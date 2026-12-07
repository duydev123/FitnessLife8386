import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { ROLES } from '../../types/roles.js';
import { notImplementedHandler } from '../../utils/notImplemented.js';

export const invoicesRouter = Router();

invoicesRouter.use(requireAuth, requireBranchScope('branchId'));
invoicesRouter.get('/', notImplementedHandler('invoices'));
invoicesRouter.post(
  '/',
  requireRole(ROLES.MEMBER, ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER),
  notImplementedHandler('invoices'),
);
invoicesRouter.patch(
  '/:invoiceId/cancel',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  notImplementedHandler('invoices'),
);

