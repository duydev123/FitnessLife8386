import { z } from 'zod';

export const branchIdParamSchema = {
  params: z.object({
    branchId: z.string().trim().min(1).max(10),
  }),
};

export const listBranchesQuerySchema = {
  query: z.object({
    status: z.enum(['Đang hoạt động', 'Tạm dừng', 'Đóng cửa']).optional(),
  }),
};

