import type { Request, Response } from 'express';
import { dbPool, hqPool } from '../../config/database.js';
import { ROLES } from '../../types/roles.js';
import { hqService } from './hq.service.js';
import type {
  CreateBranchBody,
  CreatePackageBody,
  CreateProductBody,
  CreateStaffBody,
  HqBranchesListQuery,
  HqOverviewQuery,
  HqPackagesListQuery,
  HqPayrollCommissionsQuery,
  HqPayrollExportQuery,
  HqPayrollQuery,
  HqPayrollReconcileBody,
  HqPayrollStaffDetailQuery,
  HqProductsListQuery,
  HqStaffListQuery,
  HqTransferHistoryQuery,
  TransferStaffBody,
  UpdateBranchBody,
  UpdatePackageBody,
  UpdateProductBody,
  UpdateStaffBody,
  UpdateTierBody,
} from './hq.schema.js';

const ok = (res: Response, data: unknown, status = 200, meta?: Record<string, unknown>) => {
  res.status(status).json({ success: true, data, ...(meta ? { meta } : {}) });
};

interface PagedLike {
  items: unknown[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const okPaged = (res: Response, data: PagedLike) =>
  ok(res, data, 200, { page: data.page, pageSize: data.pageSize, total: data.total, totalPages: data.totalPages });

const param = (req: Request, key: string) => (req.params as Record<string, string>)[key] as string;
const readPoolFor = (req: Request) => (req.user?.role === ROLES.HEADQUARTERS ? hqPool : dbPool);

export const hqController = {
  // overview
  async overview(req: Request, res: Response) {
    ok(res, await hqService.getOverview(req.query as unknown as HqOverviewQuery));
  },
  async refreshOverview(_req: Request, res: Response) {
    ok(res, await hqService.refreshOverviewViews());
  },

  // catalog
  async catalogSummary(_req: Request, res: Response) {
    ok(res, await hqService.catalogSummary());
  },

  async listBranches(req: Request, res: Response) {
    okPaged(res, await hqService.listBranches(req.query as unknown as HqBranchesListQuery));
  },
  async getBranch(req: Request, res: Response) {
    ok(res, await hqService.getBranch(param(req, 'branchId')));
  },
  async createBranch(req: Request, res: Response) {
    ok(res, await hqService.createBranch(req.body as CreateBranchBody), 201);
  },
  async updateBranch(req: Request, res: Response) {
    ok(res, await hqService.updateBranch(param(req, 'branchId'), req.body as UpdateBranchBody));
  },
  async deleteBranch(req: Request, res: Response) {
    ok(res, await hqService.deleteBranch(param(req, 'branchId')));
  },

  async listPackages(req: Request, res: Response) {
    okPaged(res, await hqService.listPackages(req.query as unknown as HqPackagesListQuery, readPoolFor(req)));
  },
  async getPackage(req: Request, res: Response) {
    ok(res, await hqService.getPackage(param(req, 'packageId'), readPoolFor(req)));
  },
  async createPackage(req: Request, res: Response) {
    ok(res, await hqService.createPackage(req.body as CreatePackageBody), 201);
  },
  async updatePackage(req: Request, res: Response) {
    ok(res, await hqService.updatePackage(param(req, 'packageId'), req.body as UpdatePackageBody));
  },
  async deletePackage(req: Request, res: Response) {
    ok(res, await hqService.deletePackage(param(req, 'packageId')));
  },

  async listProducts(req: Request, res: Response) {
    okPaged(res, await hqService.listProducts(req.query as unknown as HqProductsListQuery, readPoolFor(req)));
  },
  async getProduct(req: Request, res: Response) {
    ok(res, await hqService.getProduct(param(req, 'productId'), readPoolFor(req)));
  },
  async createProduct(req: Request, res: Response) {
    ok(res, await hqService.createProduct(req.body as CreateProductBody), 201);
  },
  async updateProduct(req: Request, res: Response) {
    ok(res, await hqService.updateProduct(param(req, 'productId'), req.body as UpdateProductBody));
  },
  async deleteProduct(req: Request, res: Response) {
    ok(res, await hqService.deleteProduct(param(req, 'productId')));
  },

  async listTiers(req: Request, res: Response) {
    ok(res, await hqService.listTiers(readPoolFor(req)));
  },
  async updateTier(req: Request, res: Response) {
    ok(res, await hqService.updateTier(param(req, 'tierId'), req.body as UpdateTierBody));
  },

  // staff & transfers
  async listStaff(req: Request, res: Response) {
    const data = await hqService.listStaff(req.query as unknown as HqStaffListQuery);
    okPaged(res, data);
  },
  async getStaff(req: Request, res: Response) {
    ok(res, await hqService.getStaffDetail(param(req, 'staffId')));
  },
  async createStaff(req: Request, res: Response) {
    ok(res, await hqService.createStaff(req.body as CreateStaffBody), 201);
  },
  async updateStaff(req: Request, res: Response) {
    ok(res, await hqService.updateStaff(param(req, 'staffId'), req.body as UpdateStaffBody));
  },
  async transferStaff(req: Request, res: Response) {
    ok(res, await hqService.transferStaff(param(req, 'staffId'), req.body as TransferStaffBody), 201);
  },
  async transferHistory(req: Request, res: Response) {
    okPaged(res, await hqService.listTransferHistory(req.query as unknown as HqTransferHistoryQuery));
  },

  // payroll
  async payroll(req: Request, res: Response) {
    const data = await hqService.getPayrollOverview(req.query as unknown as HqPayrollQuery);
    ok(res, data, 200, {
      page: data.summary.page,
      pageSize: data.summary.pageSize,
      total: data.summary.total,
      totalPages: data.summary.totalPages,
    });
  },
  async payrollCommissions(req: Request, res: Response) {
    okPaged(res, await hqService.listPayrollCommissions(req.query as unknown as HqPayrollCommissionsQuery));
  },
  async payrollBranches(req: Request, res: Response) {
    const data = await hqService.getPayrollOverview({
      ...(req.query as unknown as HqPayrollQuery),
      page: 1,
      pageSize: 1,
    });
    ok(res, { period: data.period, kpis: data.kpis, branchAllocations: data.branchAllocations });
  },
  async payrollStaffDetail(req: Request, res: Response) {
    ok(res, await hqService.getPayrollStaffDetail(param(req, 'staffId'), req.query as unknown as HqPayrollStaffDetailQuery));
  },
  async payrollReconcile(req: Request, res: Response) {
    ok(res, await hqService.runPayrollReconciliation(req.body as HqPayrollReconcileBody));
  },
  async payrollExport(req: Request, res: Response) {
    const { filename, content } = await hqService.exportPayrollCsv(req.query as unknown as HqPayrollExportQuery);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).send(content);
  },
};
