import { z } from 'zod';

export const updateProfileSchema = {
  body: z.object({
    hoTen: z.string().trim().min(2).max(100),
    sdt: z.string().trim().regex(/^0[0-9]{9,10}$/, 'Số điện thoại không hợp lệ'),
    gioiTinh: z.enum(['Nam', 'Nữ']),
    ngaySinh: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày sinh phải có dạng YYYY-MM-DD'),
  }),
};

export const membershipsQuerySchema = {
  query: z.object({
    search: z.string().trim().max(100).optional(),
    status: z
      .enum(['all', 'Đang hiệu lực', 'Sắp hết hạn', 'Hết hạn', 'Chờ thanh toán'])
      .default('all'),
    category: z.enum(['all', 'Gym', 'PT 1-1', 'Yoga', 'Spa']).default('all'),
    sort: z.enum(['exp_asc', 'exp_desc', 'purchase_desc']).default('exp_asc'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(6),
  }),
};

export const storeCatalogQuerySchema = {
  query: z.object({
    branchId: z.string().trim().min(1).max(10).default('CN01'),
    search: z.string().trim().max(100).optional(),
    category: z.enum(['all', 'packages', 'products']).default('all'),
  }),
};

export const storeCheckoutSchema = {
  body: z
    .object({
      branchId: z.string().trim().min(1).max(10),
      paymentMethod: z.enum(['VNPay', 'Thẻ']),
      idempotencyKey: z.string().trim().min(8).max(80).optional(),
      serviceItems: z
        .array(
          z.object({
            maGoi: z.string().trim().min(1).max(15),
            soLuong: z.coerce.number().int().min(1).max(10).default(1),
          }),
        )
        .default([]),
      productItems: z
        .array(
          z.object({
            maSanPham: z.string().trim().min(1).max(15),
            soLuong: z.coerce.number().int().min(1).max(50),
          }),
        )
        .default([]),
    })
    .refine((d) => d.serviceItems.length + d.productItems.length > 0, {
      message: 'Giỏ hàng phải có ít nhất 1 gói dịch vụ hoặc sản phẩm',
    }),
};

export const paymentCallbackSchema = {
  body: z.object({
    maHoaDon: z.string().trim().min(1).max(20),
    status: z.enum(['PAID', 'FAILED', 'CANCELLED', 'TIMEOUT']),
    signature: z.string().trim().optional(),
  }),
};

export const externalWebhookSchema = {
  body: z.object({
    maHoaDon: z.string().trim().min(1).max(20),
    status: z.enum(['PAID', 'FAILED', 'CANCELLED', 'TIMEOUT']),
    amount: z.coerce.number().nonnegative(),
    paymentMethod: z.enum(['VNPay', 'Thẻ']),
    transactionRef: z.string().trim().min(1).max(50),
    signature: z.string().trim().min(1).optional(),
  }),
};

export const invoiceParamSchema = {
  params: z.object({
    maHoaDon: z.string().trim().min(1).max(20),
  }),
};

export const retryPaymentSchema = {
  params: invoiceParamSchema.params,
  body: z.object({
    paymentMethod: z.enum(['VNPay', 'Thẻ']).optional(),
  }),
};

export const ptSlotsQuerySchema = {
  query: z.object({
    branchId: z.string().trim().min(1).max(10),
    staffId: z.string().trim().min(1).max(15),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày tập phải là YYYY-MM-DD'),
  }),
};

export const memberBookPtSchema = {
  body: z.object({
    maDangKy: z.string().trim().min(1).max(20),
    maNhanVien: z.string().trim().min(1).max(15),
    maChiNhanh: z.string().trim().min(1).max(10),
    ngayTap: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    batDau: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
    ketThuc: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  }),
};

export const appointmentIdParamSchema = {
  params: z.object({
    appointmentId: z.string().trim().min(1).max(20),
  }),
};

export const memberReschedulePtSchema = {
  params: appointmentIdParamSchema.params,
  body: z.object({
    maChiNhanh: z.string().trim().min(1).max(10),
    maNhanVien: z.string().trim().min(1).max(15),
    ngayTap: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    batDau: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
    ketThuc: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
  }),
};

export const historyCheckinsQuerySchema = {
  query: z.object({
    branchId: z.string().trim().min(1).max(10).optional(),
    from: z.string().trim().min(10).max(35).optional(),
    to: z.string().trim().min(10).max(35).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(50).default(15),
  }),
};

export const historyPagingQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().min(1).max(50).default(15),
  }),
};

export const submitReviewSchema = {
  body: z.object({
    maLichHen: z.string().trim().min(1).max(20),
    diemDanhGia: z.coerce.number().int().min(1).max(5),
    nhanXet: z.string().trim().max(500).optional(),
  }),
};

