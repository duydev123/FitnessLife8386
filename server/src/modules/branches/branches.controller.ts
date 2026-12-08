import type { Request, Response } from 'express';
import { branchesService } from './branches.service.js';

export const branchesController = {
  async list(req: Request, res: Response): Promise<void> {
    const status = typeof req.query['status'] === 'string' ? req.query['status'] : undefined;
    const branches = await branchesService.listBranches(req.user!, { status });
    res.status(200).json({
      success: true,
      data: branches,
    });
  },

  async getById(req: Request, res: Response): Promise<void> {
    const branchId = req.params['branchId'] as string;
    const branch = await branchesService.getBranchById(branchId);
    res.status(200).json({
      success: true,
      data: branch,
    });
  },
};

