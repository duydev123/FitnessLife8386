import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { hqController } from './hq.controller.js';
import {
  branchIdParamSchema,
  createBranchBodySchema,
  createPackageBodySchema,
  createProductBodySchema,
  createStaffBodySchema,
  hqBranchesListQuerySchema,
  hqOverviewQuerySchema,
  hqPackagesListQuerySchema,
  hqPayrollCommissionsQuerySchema,
  hqPayrollExportQuerySchema,
  hqPayrollQuerySchema,
  hqPayrollReconcileBodySchema,
  hqPayrollStaffDetailQuerySchema,
  hqProductsListQuerySchema,
  hqStaffListQuerySchema,
  hqTransferHistoryQuerySchema,
  packageIdParamSchema,
  productIdParamSchema,
  staffIdParamSchema,
  tierIdParamSchema,
  transferStaffBodySchema,
  updateBranchBodySchema,
  updatePackageBodySchema,
  updateProductBodySchema,
  updateStaffBodySchema,
  updateTierBodySchema,
} from './hq.schema.js';

/**
 * Headquarters (Ban Giám đốc) API — mounted at /api/v1/hq.
 * Only `headquarters` role. Screens: hq-overview, hq-catalog, hq-hr-transfers, hq-payroll-commission.
 */
export const hqRouter = Router();

hqRouter.use(requireAuth, requireRole(ROLES.HEADQUARTERS));

// ---- hq-overview ----
hqRouter.get('/overview', validateRequest({ query: hqOverviewQuerySchema }), asyncHandler(hqController.overview));
hqRouter.post('/overview/refresh', asyncHandler(hqController.refreshOverview));

// ---- hq-catalog ----
hqRouter.get('/catalog/summary', asyncHandler(hqController.catalogSummary));

hqRouter.get('/branches', validateRequest({ query: hqBranchesListQuerySchema }), asyncHandler(hqController.listBranches));
hqRouter.post('/branches', validateRequest({ body: createBranchBodySchema }), asyncHandler(hqController.createBranch));
hqRouter.get('/branches/:branchId', validateRequest({ params: branchIdParamSchema }), asyncHandler(hqController.getBranch));
hqRouter.patch(
  '/branches/:branchId',
  validateRequest({ params: branchIdParamSchema, body: updateBranchBodySchema }),
  asyncHandler(hqController.updateBranch),
);
hqRouter.delete('/branches/:branchId', validateRequest({ params: branchIdParamSchema }), asyncHandler(hqController.deleteBranch));

hqRouter.get('/packages', validateRequest({ query: hqPackagesListQuerySchema }), asyncHandler(hqController.listPackages));
hqRouter.post('/packages', validateRequest({ body: createPackageBodySchema }), asyncHandler(hqController.createPackage));
hqRouter.get('/packages/:packageId', validateRequest({ params: packageIdParamSchema }), asyncHandler(hqController.getPackage));
hqRouter.patch(
  '/packages/:packageId',
  validateRequest({ params: packageIdParamSchema, body: updatePackageBodySchema }),
  asyncHandler(hqController.updatePackage),
);
hqRouter.delete('/packages/:packageId', validateRequest({ params: packageIdParamSchema }), asyncHandler(hqController.deletePackage));

hqRouter.get('/products', validateRequest({ query: hqProductsListQuerySchema }), asyncHandler(hqController.listProducts));
hqRouter.post('/products', validateRequest({ body: createProductBodySchema }), asyncHandler(hqController.createProduct));
hqRouter.get('/products/:productId', validateRequest({ params: productIdParamSchema }), asyncHandler(hqController.getProduct));
hqRouter.patch(
  '/products/:productId',
  validateRequest({ params: productIdParamSchema, body: updateProductBodySchema }),
  asyncHandler(hqController.updateProduct),
);
hqRouter.delete('/products/:productId', validateRequest({ params: productIdParamSchema }), asyncHandler(hqController.deleteProduct));

hqRouter.get('/tiers', asyncHandler(hqController.listTiers));
hqRouter.patch(
  '/tiers/:tierId',
  validateRequest({ params: tierIdParamSchema, body: updateTierBodySchema }),
  asyncHandler(hqController.updateTier),
);

// ---- hq-hr-transfers (/staff and /employees aliases) ----
function registerStaffRoutes(router: Router, prefix: string): void {
  router.get(`${prefix}`, validateRequest({ query: hqStaffListQuerySchema }), asyncHandler(hqController.listStaff));
  router.post(`${prefix}`, validateRequest({ body: createStaffBodySchema }), asyncHandler(hqController.createStaff));
  // NOTE: static paths must be registered before `${prefix}/:staffId`
  router.get(
    `${prefix}/transfer-history`,
    validateRequest({ query: hqTransferHistoryQuerySchema }),
    asyncHandler(hqController.transferHistory),
  );
  router.get(
    `${prefix}/transfers`,
    validateRequest({ query: hqTransferHistoryQuerySchema }),
    asyncHandler(hqController.transferHistory),
  );
  router.get(`${prefix}/:staffId`, validateRequest({ params: staffIdParamSchema }), asyncHandler(hqController.getStaff));
  router.patch(
    `${prefix}/:staffId`,
    validateRequest({ params: staffIdParamSchema, body: updateStaffBodySchema }),
    asyncHandler(hqController.updateStaff),
  );
  router.post(
    `${prefix}/:staffId/transfer`,
    validateRequest({ params: staffIdParamSchema, body: transferStaffBodySchema }),
    asyncHandler(hqController.transferStaff),
  );
}

registerStaffRoutes(hqRouter, '/staff');
registerStaffRoutes(hqRouter, '/employees');

/**
 * Standalone /api/v1/staff router (Stitch hq-hr-transfers DATA_REQUIREMENTS.md compatibility).
 */
export const staffRouter = Router();
staffRouter.use(requireAuth, requireRole(ROLES.HEADQUARTERS));
registerStaffRoutes(staffRouter, '');

// ---- hq-payroll-commission ----
hqRouter.get('/payroll', validateRequest({ query: hqPayrollQuerySchema }), asyncHandler(hqController.payroll));
hqRouter.get(
  '/payroll/commissions',
  validateRequest({ query: hqPayrollCommissionsQuerySchema }),
  asyncHandler(hqController.payrollCommissions),
);
hqRouter.get('/payroll/branches', validateRequest({ query: hqPayrollQuerySchema }), asyncHandler(hqController.payrollBranches));
hqRouter.get('/payroll/export', validateRequest({ query: hqPayrollExportQuerySchema }), asyncHandler(hqController.payrollExport));
hqRouter.get(
  '/payroll/staff/:staffId',
  validateRequest({ params: staffIdParamSchema, query: hqPayrollStaffDetailQuerySchema }),
  asyncHandler(hqController.payrollStaffDetail),
);
hqRouter.post(
  '/payroll/reconcile',
  validateRequest({ body: hqPayrollReconcileBodySchema }),
  asyncHandler(hqController.payrollReconcile),
);
