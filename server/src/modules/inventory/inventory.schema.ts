import { z } from 'zod';

export const inventorySummaryQuerySchema = z.object({
  branchId: z.string().trim().min(1).max(10).optional(),
});

export const listStockQuerySchema = z.object({
  branchId: z.string().trim().min(1).max(10).optional(),
  search: z.string().trim().max(100).optional(),
  status: z.enum(['all', 'Bình thường', 'Sắp hết hàng', 'Hết hàng']).default('all'),
  sort: z.enum(['default', 'stock_asc', 'stock_desc', 'price_asc', 'price_desc']).default('default'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(8),
});

export const updateThresholdParamsSchema = z.object({
  productId: z.string().trim().min(1).max(15),
});

export const updateThresholdBodySchema = z.object({
  branchId: z.string().trim().min(1).max(10).optional(),
  warningThreshold: z.coerce.number().int().min(0).max(100000),
});

export const listTransfersQuerySchema = z.object({
  branchId: z.string().trim().min(1).max(10).optional(),
  status: z.enum(['all', 'Chờ duyệt', 'Đang chuyển', 'Hoàn thành', 'Hủy']).default('all'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(8),
});

export const createTransferBodySchema = z.object({
  fromBranchId: z.string().trim().min(1).max(10).optional(),
  toBranchId: z.string().trim().min(1).max(10),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1).max(15),
        quantity: z.coerce.number().int().min(1),
      }),
    )
    .min(1, 'Phiếu chuyển kho cần ít nhất 1 sản phẩm'),
});

export const transferIdParamsSchema = z.object({
  transferId: z.string().trim().min(1).max(20),
});

export const cancelTransferBodySchema = z.object({
  returnedToSource: z.boolean().default(false),
});

export type InventorySummaryQuery = z.infer<typeof inventorySummaryQuerySchema>;
export type ListStockQuery = z.infer<typeof listStockQuerySchema>;
export type UpdateThresholdBody = z.infer<typeof updateThresholdBodySchema>;
export type ListTransfersQuery = z.infer<typeof listTransfersQuerySchema>;
export type CreateTransferBody = z.infer<typeof createTransferBodySchema>;
export type CancelTransferBody = z.infer<typeof cancelTransferBodySchema>;
