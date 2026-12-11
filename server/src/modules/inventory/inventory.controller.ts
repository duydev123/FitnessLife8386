import type { Request, Response } from 'express';
import { AppError } from '../../utils/appError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { inventoryService } from './inventory.service.js';

export const inventoryController = {
  branches: asyncHandler(async (_req: Request, res: Response) => {
    const data = await inventoryService.listBranches();
    res.status(200).json({ success: true, data });
  }),

  stock: asyncHandler(async (req: Request, res: Response) => {
    const branchId = req.params.branchId
      ?? (req.query.branchId as string | undefined)
      ?? req.user?.branchId
      ?? '';
    const data = await inventoryService.getBranchStock(branchId);
    res.status(200).json({ success: true, data });
  }),

  transfers: asyncHandler(async (req: Request, res: Response) => {
    const branchId = (req.query.branchId as string | undefined) ?? req.user?.branchId ?? '';
    const data = await inventoryService.listTransfers(branchId);
    res.status(200).json({ success: true, data });
  }),

  createTransfer: asyncHandler(async (req: Request, res: Response) => {
    const actorId = req.user?.staffId ?? req.user?.userId;
    if (!actorId) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    const body = req.body as {
      fromBranchId: string;
      toBranchId: string;
      items?: Array<{ productId: string; quantity: number }>;
      productId?: string;
      quantity?: number;
    };
    const items = body.items ?? (
      body.productId && body.quantity !== undefined
        ? [{ productId: body.productId, quantity: body.quantity }]
        : []
    );
    const data = await inventoryService.createTransferRequest(
      { fromBranchId: body.fromBranchId, toBranchId: body.toBranchId, items },
      actorId,
      req.user?.role,
      req.user?.branchId,
    );
    res.status(201).json({ success: true, data });
  }),

  reviewTransfer: asyncHandler(async (req: Request, res: Response) => {
    const transferId = req.params.id;
    if (!transferId) {
      throw new AppError(400, 'INVALID_TRANSFER_ID', 'Mã phiếu chuyển không hợp lệ');
    }
    const branchId = (req.body.branchId as string | undefined) ?? req.user?.branchId ?? '';
    const data = await inventoryService.reviewTransferRequest(
      transferId,
      branchId,
      req.body.action as 'APPROVE' | 'REJECT',
      req.user?.role,
    );
    res.status(200).json({ success: true, data });
  }),
};
