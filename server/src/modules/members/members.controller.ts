import type { Request, Response } from 'express';
import { AppError } from '../../utils/appError.js';
import type {
  CreateMemberBody,
  ListMembersQuery,
  UpdateMemberBody,
} from './members.schema.js';
import { membersService } from './members.service.js';

export const membersController = {
  async listMembers(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const query = req.query as unknown as ListMembersQuery;
    const data = await membersService.listMembers(query);
    res.status(200).json({
      success: true,
      data,
      meta: { page: data.page, pageSize: data.pageSize, total: data.total },
    });
  },

  async getMemberDetail(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const { memberId } = req.params as { memberId: string };
    const data = await membersService.getMemberDetail(memberId);
    res.status(200).json({ success: true, data });
  },

  async createMember(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const body = req.body as CreateMemberBody;
    const data = await membersService.createMember(body);
    res.status(201).json({ success: true, data });
  },

  async updateMember(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const { memberId } = req.params as { memberId: string };
    const body = req.body as UpdateMemberBody;
    const data = await membersService.updateMember(memberId, body);
    res.status(200).json({ success: true, data });
  },
};
