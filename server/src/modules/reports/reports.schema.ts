import { z } from 'zod';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const branchOverviewQuerySchema = z
  .object({
    branchId: z.string().trim().min(1).max(10).optional(),
    period: z.enum(['this_month', 'last_month', 'custom']).default('this_month'),
    from: z.string().regex(isoDateRegex, 'from must be YYYY-MM-DD').optional(),
    to: z.string().regex(isoDateRegex, 'to must be YYYY-MM-DD').optional(),
  })
  .superRefine((data, ctx) => {
    if (data.period === 'custom') {
      if (!data.from) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['from'],
          message: 'from date is required when period is custom',
        });
      }
      if (!data.to) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['to'],
          message: 'to date is required when period is custom',
        });
      }
      if (data.from && data.to && data.from > data.to) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['to'],
          message: 'to date must be on or after from date',
        });
      }
    }
  });

export const branchOverviewCheckinsQuerySchema = z.object({
  branchId: z.string().trim().min(1).max(10).optional(),
  search: z.string().trim().max(100).optional(),
  status: z.enum(['all', 'active', 'completed']).default('all'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(5),
});

export const monthlyReportQuerySchema = z.object({
  branchId: z.string().trim().min(1).max(10).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});

export type BranchOverviewQuery = z.infer<typeof branchOverviewQuerySchema>;
export type BranchOverviewCheckinsQuery = z.infer<typeof branchOverviewCheckinsQuerySchema>;
export type MonthlyReportQuery = z.infer<typeof monthlyReportQuerySchema>;
