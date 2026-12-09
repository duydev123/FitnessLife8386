import { z } from 'zod';

export const posCatalogQuerySchema = z.object({
  branchId: z.string().trim().min(1).max(10).optional(),
});

export const posCheckoutBodySchema = z
  .object({
    branchId: z.string().trim().min(1).max(10).optional(),
    memberId: z.string().trim().min(1, 'Vui lòng chọn hội viên').max(15),
    paymentMethod: z.enum(['Tiền mặt', 'VNPay', 'Thẻ']),
    serviceItems: z
      .array(
        z.object({
          packageId: z.string().trim().min(1).max(15),
          quantity: z.coerce.number().int().min(1).max(20).default(1),
        }),
      )
      .default([]),
    productItems: z
      .array(
        z.object({
          productId: z.string().trim().min(1).max(15),
          quantity: z.coerce.number().int().min(1).max(999),
        }),
      )
      .default([]),
  })
  .superRefine((data, ctx) => {
    if (data.serviceItems.length === 0 && data.productItems.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['serviceItems'],
        message: 'Hóa đơn cần ít nhất 1 gói dịch vụ hoặc sản phẩm',
      });
    }
  });

export type PosCatalogQuery = z.infer<typeof posCatalogQuerySchema>;
export type PosCheckoutBody = z.infer<typeof posCheckoutBodySchema>;
