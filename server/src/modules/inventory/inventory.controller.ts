import type { Request, Response } from 'express';
import { AppError } from '../../utils/appError.js';
import type {
  CancelTransferBody,
  CreateTransferBody,
  InventorySummaryQuery,
  ListStockQuery,
  ListTransfersQuery,
  UpdateThresholdBody,
} from './inventory.schema.js';
import { inventoryService } from './inventory.service.js';

export const inventoryController = {
  async getSummary(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const query = req.query as unknown as InventorySummaryQuery;
    const data = await inventoryService.getSummary(req.user, query);
    res.status(200).json({ success: true, data });
  },

  async listStock(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const query = req.query as unknown as ListStockQuery;
    const paramBranchId = req.params.branchId as string | undefined;
    const data = await inventoryService.listStock(req.user, query, paramBranchId);
    res.status(200).json({
      success: true,
      data,
      meta: { page: data.page, pageSize: data.pageSize, total: data.total },
    });
  },

  async updateThreshold(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const { productId } = req.params as { productId: string };
    const body = req.body as UpdateThresholdBody;
    const data = await inventoryService.updateWarningThreshold(req.user, productId, body);
    res.status(200).json({ success: true, data });
  },

  async listTransfers(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const query = req.query as unknown as ListTransfersQuery;
    const data = await inventoryService.listTransfers(req.user, query);
    res.status(200).json({
      success: true,
      data,
      meta: { page: data.page, pageSize: data.pageSize, total: data.total },
    });
  },

  async createTransfer(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const body = req.body as CreateTransferBody;
    const data = await inventoryService.createTransfer(req.user, body);
    res.status(201).json({ success: true, data });
  },

  async dispatchTransfer(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const { transferId } = req.params as { transferId: string };
    const data = await inventoryService.dispatchTransfer(req.user, transferId);
    res.status(200).json({ success: true, data });
  },

  async receiveTransfer(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const { transferId } = req.params as { transferId: string };
    const data = await inventoryService.receiveTransfer(req.user, transferId);
    res.status(200).json({ success: true, data });
  },

  async cancelTransfer(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const { transferId } = req.params as { transferId: string };
    const body = req.body as CancelTransferBody;
    const data = await inventoryService.cancelTransfer(req.user, transferId, body);
    res.status(200).json({ success: true, data });
  },
};
