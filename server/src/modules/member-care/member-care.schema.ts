import { z } from 'zod';

export const branchQuerySchema = z.object({
  branchId: z.string().trim().min(1).optional(),
});

export const careListsQuerySchema = branchQuerySchema.extend({
  expiringWithinDays: z.coerce.number().int().min(0).max(365).optional(),
  inactiveDays: z.coerce.number().int().min(0).max(3650).optional(),
});

export const ptPerformanceQuerySchema = branchQuerySchema.extend({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must use YYYY-MM').optional(),
});

export const toggleServiceBodySchema = z.object({
  branchId: z.string().trim().min(1).optional(),
  serviceId: z.string().trim().min(1),
  isActive: z.boolean(),
});
