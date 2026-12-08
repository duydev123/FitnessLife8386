import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { invoicesController } from './invoices.controller.js';
import {
  cancelInvoiceBodySchema,
  cancelInvoiceParamsSchema,
  invoiceParamsSchema,
  invoiceListQuerySchema,
} from './invoices.schema.js';

export const invoicesRouter = Router();

invoicesRouter.use(requireAuth, requireBranchScope('branchId'));
invoicesRouter.get(
  '/',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ query: invoiceListQuerySchema }),
  invoicesController.index,
);
invoicesRouter.get(
  '/:id',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ params: invoiceParamsSchema }),
  invoicesController.show,
);
invoicesRouter.post(
  '/:id/cancel',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ params: cancelInvoiceParamsSchema, body: cancelInvoiceBodySchema }),
  invoicesController.cancel,
);

invoicesRouter.patch(
  '/:invoiceId/pay',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ params: cancelInvoiceParamsSchema, body: cancelInvoiceBodySchema }),
  invoicesController.cancel,
);

invoicesRouter.patch(
  '/:invoiceId/cancel',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ params: invoiceIdParamsSchema, body: cancelInvoiceBodySchema }),
  asyncHandler(invoicesController.cancelInvoice),
);
