import type { Request, Response } from 'express';
import { checkinService } from './checkin.service.js';

export const checkinController = {
  async checkIn(req: Request, res: Response): Promise<void> {
    const data = await checkinService.checkIn(req.user!, req.body);
    res.status(201).json({
      success: true,
      data,
    });
  },

  async checkOut(req: Request, res: Response): Promise<void> {
    const data = await checkinService.checkOut(req.user!, req.body);
    res.status(200).json({
      success: true,
      data,
    });
  },

  async getOccupancy(req: Request, res: Response): Promise<void> {
    const branchId = req.params['branchId'] as string;
    const data = await checkinService.getOccupancy(branchId, req.user?.role);
    res.status(200).json({
      success: true,
      data,
    });
  },

  async getHistory(req: Request, res: Response): Promise<void> {
    const result = await checkinService.getHistory(req.user!, req.query as never);
    res.status(200).json({
      success: true,
      data: result.items,
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
      },
    });
  },
};

