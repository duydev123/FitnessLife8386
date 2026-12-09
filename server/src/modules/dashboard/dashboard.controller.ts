import type { Request, Response } from 'express';
import type { ApiSuccessResponse } from '../../types/api.types.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { dashboardService } from './dashboard.service.js';

export const dashboardController = {
  overview: asyncHandler(async (req: Request, res: Response) => {
    const branchId = (req.query.branchId as string | undefined) ?? req.user?.branchId ?? '';
    const data = await dashboardService.getBranchOverview(branchId, {
      date: req.query.date as string | undefined,
      occupancyDate: req.query.occupancyDate as string | undefined,
      revenueFrom: req.query.revenueFrom as string | undefined,
      revenueTo: req.query.revenueTo as string | undefined,
    });
    res.status(200).json({ success: true, data } satisfies ApiSuccessResponse<typeof data>);
  }),
};
