import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { notImplementedHandler } from '../../utils/notImplemented.js';
import { invoicesController } from './invoices.controller.js';
import {
  cancelInvoiceBodySchema,
  invoiceIdParamsSchema,
  listInvoicesQuerySchema,
  payInvoiceBodySchema,
} from './invoices.schema.js';

export const invoicesRouter = Router();

invoicesRouter.use(requireAuth, requireBranchScope('branchId'));

invoicesRouter.get(
  '/',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ query: listInvoicesQuerySchema }),
  asyncHandler(invoicesController.listInvoices),
);

invoicesRouter.get(
  '/:invoiceId',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ params: invoiceIdParamsSchema }),
  asyncHandler(invoicesController.getInvoiceDetail),
);

invoicesRouter.post(
  '/',
  requireRole(ROLES.MEMBER, ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER),
  notImplementedHandler('invoices'),
);

invoicesRouter.patch(
  '/:invoiceId/pay',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ params: invoiceIdParamsSchema, body: payInvoiceBodySchema }),
  asyncHandler(invoicesController.payInvoice),
);

invoicesRouter.patch(
  '/:invoiceId/cancel',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ params: invoiceIdParamsSchema, body: cancelInvoiceBodySchema }),
  asyncHandler(invoicesController.cancelInvoice),
);
