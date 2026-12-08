import type { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { memberCareService } from './member-care.service.js';

function getBranchId(req: Request): string {
  return (req.query.branchId as string | undefined)
    ?? (req.body.branchId as string | undefined)
    ?? req.user?.branchId
    ?? '';
}

export const memberCareController = {
  services: asyncHandler(async (req: Request, res: Response) => {
    const data = await memberCareService.getBranchServices(getBranchId(req));
    res.status(200).json({ success: true, data });
  }),

  toggleService: asyncHandler(async (req: Request, res: Response) => {
    const data = await memberCareService.toggleBranchService(
      getBranchId(req),
      req.body.serviceId as string,
      req.body.isActive as boolean,
    );
    res.status(200).json({ success: true, data });
  }),

  careLists: asyncHandler(async (req: Request, res: Response) => {
    const data = await memberCareService.getCareLists(
      getBranchId(req),
      req.query.expiringWithinDays === undefined ? 30 : Number(req.query.expiringWithinDays),
      req.query.inactiveDays === undefined ? 14 : Number(req.query.inactiveDays),
    );
    res.status(200).json({ success: true, data });
  }),

  ptPerformance: asyncHandler(async (req: Request, res: Response) => {
    const data = await memberCareService.getPtPerformance(
      getBranchId(req),
      req.query.month as string | undefined,
    );
    res.status(200).json({ success: true, data });
  }),
};
