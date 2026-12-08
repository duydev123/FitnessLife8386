import { z } from 'zod';

const monthRegex = /^\d{4}-\d{2}(-\d{2})?$/;

export const monthlyCheckinsQuerySchema = {
  query: z.object({
    branchId: z.string().trim().min(1).max(10).optional(),
    fromMonth: z.string().regex(monthRegex, 'Định dạng tháng phải là YYYY-MM hoặc YYYY-MM-DD').optional(),
    toMonth: z.string().regex(monthRegex, 'Định dạng tháng phải là YYYY-MM hoặc YYYY-MM-DD').optional(),
  }),
};

export const monthlyRevenueQuerySchema = {
  query: z.object({
    branchId: z.string().trim().min(1).max(10).optional(),
    fromMonth: z.string().regex(monthRegex, 'Định dạng tháng phải là YYYY-MM hoặc YYYY-MM-DD').optional(),
    toMonth: z.string().regex(monthRegex, 'Định dạng tháng phải là YYYY-MM hoặc YYYY-MM-DD').optional(),
    kenhLap: z.enum(['Quầy', 'Online']).optional(),
  }),
};

export const branchOverviewParamSchema = {
  params: z.object({
    branchId: z.string().trim().min(1).max(10),
  }),
};

