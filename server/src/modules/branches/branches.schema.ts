import { z } from 'zod';

export const operationsSummaryQuerySchema = z.object({
  branchId: z.string().trim().min(1).max(10).optional(),
  expiringDays: z.coerce.number().int().min(1).max(180).default(30),
  inactiveDays: z.coerce.number().int().min(1).max(365).default(14),
});

export const expiringMembersQuerySchema = z.object({
  branchId: z.string().trim().min(1).max(10).optional(),
  search: z.string().trim().max(100).optional(),
  days: z.coerce.number().int().min(1).max(180).default(30),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(6),
});

export const inactiveMembersQuerySchema = z.object({
  branchId: z.string().trim().min(1).max(10).optional(),
  search: z.string().trim().max(100).optional(),
  inactiveDays: z.coerce.number().int().min(1).max(365).default(14),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(6),
});

export const branchServicesQuerySchema = z.object({
  branchId: z.string().trim().min(1).max(10).optional(),
});

export const updateBranchServiceParamsSchema = z.object({
  packageId: z.string().trim().min(1).max(15),
});

export const updateBranchServiceBodySchema = z.object({
  branchId: z.string().trim().min(1).max(10).optional(),
  status: z.enum(['Đang hoạt động', 'Tạm ngừng']),
});

export const trainersPerformanceQuerySchema = z.object({
  branchId: z.string().trim().min(1).max(10).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});

export const trainerHistoryParamsSchema = z.object({
  staffId: z.string().trim().min(1).max(15),
});

export type OperationsSummaryQuery = z.infer<typeof operationsSummaryQuerySchema>;
export type ExpiringMembersQuery = z.infer<typeof expiringMembersQuerySchema>;
export type InactiveMembersQuery = z.infer<typeof inactiveMembersQuerySchema>;
export type BranchServicesQuery = z.infer<typeof branchServicesQuerySchema>;
export type UpdateBranchServiceBody = z.infer<typeof updateBranchServiceBodySchema>;
export type TrainersPerformanceQuery = z.infer<typeof trainersPerformanceQuerySchema>;
