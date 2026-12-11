import type { Request, Response } from 'express';
import { AppError } from '../../utils/appError.js';
import type { PosCatalogQuery, PosCheckoutBody } from './memberships.schema.js';
import { membershipsService } from './memberships.service.js';

export const membershipsController = {
  async getPosCatalog(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const query = req.query as unknown as PosCatalogQuery;
    const data = await membershipsService.getPosCatalog(req.user, query);
    res.status(200).json({ success: true, data });
  },

  async posCheckout(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const body = req.body as PosCheckoutBody;
    const data = await membershipsService.posCheckout(req.user, body);
    res.status(201).json({ success: true, data });
  },

  async listSubscriptions(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const branchId = req.query.branchId as string | undefined;
    const data = await membershipsService.listSubscriptions(req.user, branchId);
    res.status(200).json({ success: true, data });
  },
};
