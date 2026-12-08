import { z } from 'zod';

export const stockQuerySchema = z.object({
  branchId: z.string().trim().min(1).optional(),
});

export const stockParamsSchema = z.object({
  branchId: z.string().trim().min(1),
});

export const transferBodySchema = z.object({
  fromBranchId: z.string().trim().min(1),
  toBranchId: z.string().trim().min(1),
  items: z.array(z.object({
    productId: z.string().trim().min(1),
    quantity: z.coerce.number().int().positive(),
  })).min(1).optional(),
  productId: z.string().trim().min(1).optional(),
  quantity: z.coerce.number().int().positive().optional(),
}).superRefine((value, context) => {
  const legacyItemProvided = value.productId !== undefined || value.quantity !== undefined;
  if (!value.items && (value.productId === undefined || value.quantity === undefined)) {
    context.addIssue({
      code: 'custom',
      message: 'Provide transfer items or a productId and quantity',
      path: ['items'],
    });
  }
  if (value.items && legacyItemProvided) {
    context.addIssue({
      code: 'custom',
      message: 'Use either items or productId/quantity, not both',
      path: ['items'],
    });
  }
});

export const reviewTransferParamsSchema = z.object({
  id: z.string().trim().min(1),
});

export const reviewTransferBodySchema = z.object({
  branchId: z.string().trim().min(1).optional(),
  action: z.enum(['APPROVE', 'REJECT']),
});
