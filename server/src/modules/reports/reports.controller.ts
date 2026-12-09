import type { Request, Response } from 'express';
import { AppError } from '../../utils/appError.js';
import type {
  BranchOverviewCheckinsQuery,
  BranchOverviewQuery,
  MonthlyReportQuery,
} from './reports.schema.js';
import { reportsService } from './reports.service.js';

export const reportsController = {
  async getBranchOverview(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    const query = req.query as unknown as BranchOverviewQuery;
    const data = await reportsService.getBranchOverview(req.user, query);
    res.status(200).json({ success: true, data });
  },

  async getTodayCheckins(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    const query = req.query as unknown as BranchOverviewCheckinsQuery;
    const data = await reportsService.getTodayCheckins(req.user, query);
    res.status(200).json({
      success: true,
      data,
      meta: {
        page: data.page,
        pageSize: data.pageSize,
        total: data.total,
      },
    });
  },

  async getMonthlyRevenue(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    const query = req.query as unknown as MonthlyReportQuery;
    const data = await reportsService.getMonthlyRevenue(req.user, query);
    res.status(200).json({ success: true, data });
  },

  async getMonthlyCheckins(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    const query = req.query as unknown as MonthlyReportQuery;
    const data = await reportsService.getMonthlyCheckins(req.user, query);
    res.status(200).json({ success: true, data });
  },
};
