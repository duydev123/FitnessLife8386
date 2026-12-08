import type { Request, Response } from 'express';
import { reportsService } from './reports.service.js';

export const reportsController = {
  async getMonthlyCheckins(req: Request, res: Response): Promise<void> {
    const data = await reportsService.getMonthlyCheckins(req.user!, req.query as never);
    res.status(200).json({
      success: true,
      data,
    });
  },

  async getMonthlyRevenue(req: Request, res: Response): Promise<void> {
    const data = await reportsService.getMonthlyRevenue(req.user!, req.query as never);
    res.status(200).json({
      success: true,
      data,
    });
  },

  async getBranchOverview(req: Request, res: Response): Promise<void> {
    const branchId = req.params['branchId'] as string;
    const data = await reportsService.getBranchOverview(branchId);
    res.status(200).json({
      success: true,
      data,
    });
  },

  async getHqOverview(_req: Request, res: Response): Promise<void> {
    const data = await reportsService.getHqOverview();
    res.status(200).json({
      success: true,
      data,
    });
  },

  async refreshMaterializedViews(_req: Request, res: Response): Promise<void> {
    const data = await reportsService.refreshMaterializedViews();
    res.status(200).json({
      success: true,
      data,
    });
  },
};

