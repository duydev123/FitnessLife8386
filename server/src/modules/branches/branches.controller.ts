import type { Request, Response } from 'express';
import { AppError } from '../../utils/appError.js';
import type {
  BranchServicesQuery,
  ExpiringMembersQuery,
  InactiveMembersQuery,
  OperationsSummaryQuery,
  TrainersPerformanceQuery,
  UpdateBranchServiceBody,
} from './branches.schema.js';
import { branchesService } from './branches.service.js';

export const branchesController = {
  async getOperationsSummary(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const query = req.query as unknown as OperationsSummaryQuery;
    const data = await branchesService.getOperationsSummary(req.user, query);
    res.status(200).json({ success: true, data });
  },

  async listExpiringMembers(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const query = req.query as unknown as ExpiringMembersQuery;
    const data = await branchesService.listExpiringMembers(req.user, query);
    res.status(200).json({
      success: true,
      data,
      meta: { page: data.page, pageSize: data.pageSize, total: data.total },
    });
  },

  async listInactiveMembers(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const query = req.query as unknown as InactiveMembersQuery;
    const data = await branchesService.listInactiveMembers(req.user, query);
    res.status(200).json({
      success: true,
      data,
      meta: { page: data.page, pageSize: data.pageSize, total: data.total },
    });
  },

  async listBranchServices(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const query = req.query as unknown as BranchServicesQuery;
    const data = await branchesService.listBranchServices(req.user, query);
    res.status(200).json({ success: true, data });
  },

  async updateBranchServiceStatus(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const { packageId } = req.params as { packageId: string };
    const body = req.body as UpdateBranchServiceBody;
    const data = await branchesService.updateBranchServiceStatus(req.user, packageId, body);
    res.status(200).json({ success: true, data });
  },

  async listTrainersPerformance(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const query = req.query as unknown as TrainersPerformanceQuery;
    const data = await branchesService.listTrainersPerformance(req.user, query);
    res.status(200).json({ success: true, data });
  },

  async listTrainerWorkHistory(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const { staffId } = req.params as { staffId: string };
    const data = await branchesService.listTrainerWorkHistory(req.user, staffId);
    res.status(200).json({ success: true, data });
  },

  async listBranches(_req: Request, res: Response): Promise<void> {
    const data = await branchesService.listBranches();
    res.status(200).json({ success: true, data });
  },

  async getBranchById(req: Request, res: Response): Promise<void> {
    const { branchId } = req.params as { branchId: string };
    const data = await branchesService.getBranchById(branchId);
    res.status(200).json({ success: true, data });
  },
};
