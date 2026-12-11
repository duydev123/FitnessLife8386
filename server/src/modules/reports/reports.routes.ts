import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { hqController } from '../hq/hq.controller.js';
import {
  hqOverviewQuerySchema,
  hqPayrollCommissionsQuerySchema,
  hqPayrollExportQuerySchema,
  hqPayrollQuerySchema,
  hqPayrollReconcileBodySchema,
  hqPayrollStaffDetailQuerySchema,
  staffIdParamSchema,
} from '../hq/hq.schema.js';
import { reportsController } from './reports.controller.js';
import {
  branchOverviewCheckinsQuerySchema,
  branchOverviewQuerySchema,
  monthlyReportQuerySchema,
} from './reports.schema.js';

export const reportsRouter = Router();

reportsRouter.use(
  requireAuth,
  requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  requireBranchScope('branchId'),
);

reportsRouter.get(
  '/branch-overview',
  validateRequest({ query: branchOverviewQuerySchema }),
  asyncHandler(reportsController.getBranchOverview),
);

reportsRouter.get(
  '/branch-overview/checkins',
  validateRequest({ query: branchOverviewCheckinsQuerySchema }),
  asyncHandler(reportsController.getTodayCheckins),
);

reportsRouter.get(
  '/checkins/monthly',
  validateRequest({ query: monthlyReportQuerySchema }),
  asyncHandler(reportsController.getMonthlyCheckins),
);

reportsRouter.get(
  '/revenue/monthly',
  validateRequest({ query: monthlyReportQuerySchema }),
  asyncHandler(reportsController.getMonthlyRevenue),
);

// Headquarters report & payroll endpoints (Stitch DATA_REQUIREMENTS.md: GET /api/v1/reports/hq/overview)
reportsRouter.get(
  '/hq/overview',
  requireRole(ROLES.HEADQUARTERS),
  validateRequest({ query: hqOverviewQuerySchema }),
  asyncHandler(hqController.overview),
);
reportsRouter.post(
  '/hq/overview/refresh',
  requireRole(ROLES.HEADQUARTERS),
  asyncHandler(hqController.refreshOverview),
);
reportsRouter.get(
  '/hq-overview',
  requireRole(ROLES.HEADQUARTERS),
  validateRequest({ query: hqOverviewQuerySchema }),
  asyncHandler(hqController.overview),
);
reportsRouter.post(
  '/hq-overview/refresh',
  requireRole(ROLES.HEADQUARTERS),
  asyncHandler(hqController.refreshOverview),
);
reportsRouter.get(
  '/payroll',
  requireRole(ROLES.HEADQUARTERS),
  validateRequest({ query: hqPayrollQuerySchema }),
  asyncHandler(hqController.payroll),
);
reportsRouter.get(
  '/payroll/commissions',
  requireRole(ROLES.HEADQUARTERS),
  validateRequest({ query: hqPayrollCommissionsQuerySchema }),
  asyncHandler(hqController.payrollCommissions),
);
reportsRouter.get(
  '/payroll/branches',
  requireRole(ROLES.HEADQUARTERS),
  validateRequest({ query: hqPayrollQuerySchema }),
  asyncHandler(hqController.payrollBranches),
);
reportsRouter.get(
  '/payroll/export',
  requireRole(ROLES.HEADQUARTERS),
  validateRequest({ query: hqPayrollExportQuerySchema }),
  asyncHandler(hqController.payrollExport),
);
reportsRouter.get(
  '/payroll/staff/:staffId',
  requireRole(ROLES.HEADQUARTERS),
  validateRequest({ params: staffIdParamSchema, query: hqPayrollStaffDetailQuerySchema }),
  asyncHandler(hqController.payrollStaffDetail),
);
reportsRouter.post(
  '/payroll/reconcile',
  requireRole(ROLES.HEADQUARTERS),
  validateRequest({ body: hqPayrollReconcileBodySchema }),
  asyncHandler(hqController.payrollReconcile),
);
