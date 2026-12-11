import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { memberPortalController } from './member-portal.controller.js';
import {
  appointmentIdParamSchema,
  externalWebhookSchema,
  historyCheckinsQuerySchema,
  historyPagingQuerySchema,
  invoiceParamSchema,
  memberBookPtSchema,
  memberReschedulePtSchema,
  membershipsQuerySchema,
  paymentCallbackSchema,
  ptSlotsQuerySchema,
  retryPaymentSchema,
  storeCatalogQuerySchema,
  storeCheckoutSchema,
  submitReviewSchema,
  updateProfileSchema,
} from './member-portal.schema.js';

export const memberPortalRouter = Router();

// External provider webhook (uses HMAC signature verification instead of member JWT)
memberPortalRouter.post(
  '/store/webhook',
  validateRequest(externalWebhookSchema),
  memberPortalController.externalWebhook,
);

memberPortalRouter.use(requireAuth, requireRole(ROLES.MEMBER));

memberPortalRouter.get('/overview', memberPortalController.getOverview);
memberPortalRouter.get('/qr-pass', memberPortalController.getQrPass);
memberPortalRouter.get(
  '/memberships',
  validateRequest(membershipsQuerySchema),
  memberPortalController.getMemberships,
);
memberPortalRouter.patch(
  '/profile',
  validateRequest(updateProfileSchema),
  memberPortalController.updateProfile,
);

memberPortalRouter.get(
  '/store/catalog',
  validateRequest(storeCatalogQuerySchema),
  memberPortalController.getStoreCatalog,
);
memberPortalRouter.post(
  '/store/checkout',
  validateRequest(storeCheckoutSchema),
  memberPortalController.checkout,
);
memberPortalRouter.post(
  '/store/payment-callback',
  validateRequest(paymentCallbackSchema),
  memberPortalController.paymentCallback,
);
memberPortalRouter.get(
  '/store/payments/:maHoaDon',
  validateRequest(invoiceParamSchema),
  memberPortalController.getPaymentSession,
);
memberPortalRouter.post(
  '/store/payments/:maHoaDon/retry',
  validateRequest(retryPaymentSchema),
  memberPortalController.retryPayment,
);
memberPortalRouter.post(
  '/store/payments/:maHoaDon/cancel',
  validateRequest(invoiceParamSchema),
  memberPortalController.cancelPendingPayment,
);

memberPortalRouter.get('/pt/options', memberPortalController.getPtOptions);
memberPortalRouter.get(
  '/pt/slots',
  validateRequest(ptSlotsQuerySchema),
  memberPortalController.getPtSlots,
);
memberPortalRouter.post(
  '/pt/appointments',
  validateRequest(memberBookPtSchema),
  memberPortalController.bookPt,
);
memberPortalRouter.patch(
  '/pt/appointments/:appointmentId/reschedule',
  validateRequest(memberReschedulePtSchema),
  memberPortalController.reschedulePt,
);
memberPortalRouter.patch(
  '/pt/appointments/:appointmentId/cancel',
  validateRequest(appointmentIdParamSchema),
  memberPortalController.cancelPt,
);

memberPortalRouter.get(
  '/history/checkins',
  validateRequest(historyCheckinsQuerySchema),
  memberPortalController.getCheckinHistory,
);
memberPortalRouter.get(
  '/history/pt',
  validateRequest(historyPagingQuerySchema),
  memberPortalController.getPtHistory,
);
memberPortalRouter.get(
  '/history/invoices',
  validateRequest(historyPagingQuerySchema),
  memberPortalController.getInvoiceHistory,
);
memberPortalRouter.get(
  '/history/invoices/:maHoaDon',
  validateRequest(invoiceParamSchema),
  memberPortalController.getInvoiceDetail,
);
memberPortalRouter.post(
  '/reviews',
  validateRequest(submitReviewSchema),
  memberPortalController.submitReview,
);

