import { z } from 'zod';

export const overviewQuerySchema = z.object({
  branchId: z.string().trim().min(1).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD').optional(),
  occupancyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Occupancy date must use YYYY-MM-DD').optional(),
  revenueFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Revenue start must use YYYY-MM-DD').optional(),
  revenueTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Revenue end must use YYYY-MM-DD').optional(),
}).superRefine((query, context) => {
  for (const [field, value] of [
    ['date', query.date],
    ['occupancyDate', query.occupancyDate],
    ['revenueFrom', query.revenueFrom],
    ['revenueTo', query.revenueTo],
  ] as const) {
    if (!value) continue;
    const parsedDate = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== value) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: [field],
        message: 'Date must be a valid calendar date',
      });
    }
  }

  if (query.revenueFrom && query.revenueTo && query.revenueFrom > query.revenueTo) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['revenueTo'],
      message: 'Revenue end must be on or after the start date',
    });
  }
  if (query.revenueFrom && query.revenueTo) {
    const startTime = new Date(`${query.revenueFrom}T00:00:00.000Z`).getTime();
    const endTime = new Date(`${query.revenueTo}T00:00:00.000Z`).getTime();
    if (endTime - startTime > 365 * 86_400_000) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['revenueTo'],
        message: 'Revenue date range cannot exceed 366 days',
      });
    }
  }
});
