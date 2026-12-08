import { z } from 'zod';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const listInvoicesQuerySchema = z.object({
  branchId: z.string().trim().min(1).max(10).optional(),
  search: z.string().trim().max(100).optional(),
  from: z.string().regex(isoDateRegex, 'from must be YYYY-MM-DD').optional(),
  to: z.string().regex(isoDateRegex, 'to must be YYYY-MM-DD').optional(),
  status: z.enum(['all', 'Đã thanh toán', 'Chưa thanh toán', 'Đã hủy']).default('all'),
  channel: z.enum(['all', 'Online', 'Offline']).default('all'),
  paymentMethod: z.enum(['all', 'Tiền mặt', 'VNPay', 'Thẻ']).default('all'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(8),
});

export const invoiceIdParamsSchema = z.object({
  invoiceId: z.string().trim().min(1).max(20),
});

export const payInvoiceBodySchema = z.object({
  paymentMethod: z.enum(['Tiền mặt', 'VNPay', 'Thẻ']).optional(),
});

export const cancelInvoiceBodySchema = z.object({
  reason: z.string().trim().min(3, 'Lý do hủy phải có ít nhất 3 ký tự').max(255),
  restockProducts: z.boolean().default(false),
});

export type ListInvoicesQuery = z.infer<typeof listInvoicesQuerySchema>;
export type PayInvoiceBody = z.infer<typeof payInvoiceBodySchema>;
export type CancelInvoiceBody = z.infer<typeof cancelInvoiceBodySchema>;
