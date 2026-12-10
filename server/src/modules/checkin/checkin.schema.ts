import { z } from 'zod';

export const checkinBodySchema = {
  body: z.object({
    maHoiVien: z.string().trim().min(1, 'Mã hội viên không được để trống').max(15),
    branchId: z.string().trim().min(1).max(10).optional(),
    cuaKiemSoat: z.string().trim().min(1).max(50).default('Cổng chính'),
    thietBi: z.string().trim().min(1).max(50).default('Kiosk-01'),
    thoiGian: z.string().datetime({ offset: true }).or(z.string().datetime()).optional(),
  }),
};

export const checkoutBodySchema = {
  body: z.object({
    maHoiVien: z.string().trim().min(1, 'Mã hội viên không được để trống').max(15),
    branchId: z.string().trim().min(1).max(10).optional(),
    thoiGianRa: z.string().datetime({ offset: true }).or(z.string().datetime()).optional(),
  }),
};

export const occupancyParamSchema = {
  params: z.object({
    branchId: z.string().trim().min(1).max(10),
  }),
};

export const checkinHistoryQuerySchema = {
  query: z.object({
    branchId: z.string().trim().min(1).max(10).optional(),
    maHoiVien: z.string().trim().min(1).max(15).optional(),
    from: z.string().trim().min(10).max(35).optional(),
    to: z.string().trim().min(10).max(35).optional(),
    activeOnly: z.enum(['true', 'false']).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  }),
};

