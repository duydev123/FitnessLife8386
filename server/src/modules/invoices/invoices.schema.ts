import { z } from 'zod';

const dateOnlySchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, 'Date must be a real calendar date');

export const invoiceListQuerySchema = z.object({
  branchId: z.string().trim().min(1).optional(),
  status: z.enum(['Chưa thanh toán', 'Đã thanh toán', 'Đã hủy']).optional(),
  search: z.string().trim().max(100).optional(),
  channel: z.enum(['Online', 'Offline']).optional(),
  paymentMethod: z.enum(['Tiền mặt', 'VNPay', 'Thẻ']).optional(),
  dateFrom: dateOnlySchema.optional(),
  dateTo: dateOnlySchema.optional(),
}).superRefine((query, context) => {
  if (query.dateFrom && query.dateTo && query.dateFrom > query.dateTo) {
    context.addIssue({
      code: 'custom',
      message: 'dateFrom must not be after dateTo',
      path: ['dateTo'],
    });
  }
});

export const invoiceParamsSchema = z.object({
  id: z.string().trim().min(1),
});

export const cancelInvoiceParamsSchema = z.object({
  id: z.string().trim().min(1).optional(),
  invoiceId: z.string().trim().min(1).optional(),
});

export const cancelInvoiceBodySchema = z.object({
  branchId: z.string().trim().min(1).optional(),
  reason: z.string().trim().min(1).max(255),
});
