import { z } from 'zod';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HH_MM_RE = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
const PHONE_CLEAN_RE = /^0[0-9]{9,10}$/;
const CCCD_RE = /^[0-9]{12}$/;

function normalizePhone(raw: string): string {
  return raw.replace(/[\s.-]+/g, '').trim();
}

function normalizePackageCategory(raw: string): 'Gym' | 'Yoga' | 'PT 1-1' | 'Spa' {
  const trimmed = raw.trim();
  if (trimmed === 'PT' || trimmed === 'PT 1-1') return 'PT 1-1';
  if (trimmed === 'Gym' || trimmed === 'Yoga' || trimmed === 'Spa') return trimmed;
  return trimmed as 'Gym';
}

// ============================================================================
// 1. HQ Overview Schemas (hq-overview)
// ============================================================================
export const hqOverviewQuerySchema = z
  .object({
    period: z
      .enum(['this_month', 'last_month', 'custom', 'current', 'previous'])
      .default('this_month')
      .transform((val): 'this_month' | 'last_month' | 'custom' => {
        if (val === 'current') return 'this_month';
        if (val === 'previous') return 'last_month';
        return val;
      }),
    from: z.string().regex(ISO_DATE_RE, 'from must be YYYY-MM-DD').optional(),
    to: z.string().regex(ISO_DATE_RE, 'to must be YYYY-MM-DD').optional(),
  })
  .superRefine((data, ctx) => {
    if (data.period === 'custom') {
      if (!data.from || !data.to) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['from'],
          message: 'from and to dates are required when period=custom',
        });
      } else if (data.from > data.to) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['to'],
          message: 'to must be greater than or equal to from',
        });
      }
    }
  });

export type HqOverviewQuery = z.infer<typeof hqOverviewQuerySchema>;

// ============================================================================
// 2. HQ Catalog Schemas (hq-catalog: Branches, Packages, Products, Tiers)
// ============================================================================
export const hqBranchesListQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(['all', 'Đang hoạt động', 'Tạm dừng', 'Đóng cửa']).default('all'),
  sort: z.enum(['code', 'name', 'capacity_desc']).default('code'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});

export type HqBranchesListQuery = z.infer<typeof hqBranchesListQuerySchema>;

export const branchIdParamSchema = z.object({
  branchId: z.string().trim().min(1).max(10),
});

export const createBranchBodySchema = z
  .object({
    branchId: z.string().trim().min(2).max(10).optional(),
    branchName: z.string().trim().min(2, 'Tên chi nhánh tối thiểu 2 ký tự').max(100),
    status: z.enum(['Đang hoạt động', 'Tạm dừng', 'Đóng cửa']).default('Đang hoạt động'),
    address: z.string().trim().min(2, 'Địa chỉ không được để trống').max(255),
    phone: z
      .string()
      .transform(normalizePhone)
      .refine((v) => PHONE_CLEAN_RE.test(v), 'Số điện thoại phải gồm 10-11 chữ số bắt đầu bằng 0'),
    openTime: z.string().regex(HH_MM_RE, 'Giờ mở cửa phải theo định dạng HH:MM'),
    closeTime: z.string().regex(HH_MM_RE, 'Giờ đóng cửa phải theo định dạng HH:MM'),
    capacity: z.coerce.number().int().min(1, 'Sức chứa tối đa phải là số nguyên dương').max(10000),
  })
  .refine((b) => b.closeTime.slice(0, 5) > b.openTime.slice(0, 5), {
    path: ['closeTime'],
    message: 'Giờ đóng cửa phải sau giờ mở cửa',
  });

export type CreateBranchBody = z.infer<typeof createBranchBodySchema>;

export const updateBranchBodySchema = z
  .object({
    branchName: z.string().trim().min(2).max(100).optional(),
    status: z.enum(['Đang hoạt động', 'Tạm dừng', 'Đóng cửa']).optional(),
    address: z.string().trim().min(2).max(255).optional(),
    phone: z
      .string()
      .transform(normalizePhone)
      .refine((v) => PHONE_CLEAN_RE.test(v), 'Số điện thoại phải gồm 10-11 chữ số bắt đầu bằng 0')
      .optional(),
    openTime: z.string().regex(HH_MM_RE, 'Giờ mở cửa phải theo định dạng HH:MM').optional(),
    closeTime: z.string().regex(HH_MM_RE, 'Giờ đóng cửa phải theo định dạng HH:MM').optional(),
    capacity: z.coerce.number().int().min(1).max(10000).optional(),
  })
  .refine(
    (b) => !b.openTime || !b.closeTime || b.closeTime.slice(0, 5) > b.openTime.slice(0, 5),
    {
      path: ['closeTime'],
      message: 'Giờ đóng cửa phải sau giờ mở cửa',
    },
  );

export type UpdateBranchBody = z.infer<typeof updateBranchBodySchema>;

export const hqPackagesListQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z
    .enum(['all', 'Gym', 'Yoga', 'PT', 'PT 1-1', 'Spa'])
    .default('all')
    .transform((v) => (v === 'PT' ? 'PT 1-1' : v)),
  sort: z.enum(['code', 'price_asc', 'price_desc']).default('code'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});

export type HqPackagesListQuery = z.infer<typeof hqPackagesListQuerySchema>;

export const packageIdParamSchema = z.object({
  packageId: z.string().trim().min(1).max(15),
});

export const createPackageBodySchema = z
  .object({
    packageId: z.string().trim().min(2).max(15).optional(),
    packageName: z.string().trim().min(3, 'Tên gói tối thiểu 3 ký tự').max(100),
    category: z
      .string()
      .transform(normalizePackageCategory)
      .refine((v) => ['Gym', 'Yoga', 'PT 1-1', 'Spa'].includes(v), 'Loại dịch vụ không hợp lệ'),
    durationDays: z.coerce.number().int().positive().nullable().optional(),
    ptSessions: z.coerce.number().int().positive().nullable().optional(),
    unitPrice: z.coerce.number().positive('Đơn giá phải lớn hơn 0'),
  })
  .superRefine((data, ctx) => {
    if (data.category === 'PT 1-1' && (!data.ptSessions || data.ptSessions <= 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ptSessions'],
        message: 'Gói PT 1-1 bắt buộc phải có số buổi PT (ptSessions > 0)',
      });
    }
  });

export type CreatePackageBody = z.infer<typeof createPackageBodySchema>;

export const updatePackageBodySchema = z.object({
  packageName: z.string().trim().min(3).max(100).optional(),
  durationDays: z.coerce.number().int().positive().nullable().optional(),
  ptSessions: z.coerce.number().int().positive().nullable().optional(),
  unitPrice: z.coerce.number().positive().optional(),
});

export type UpdatePackageBody = z.infer<typeof updatePackageBodySchema>;

export const hqProductsListQuerySchema = z.object({
  search: z.string().trim().max(150).optional(),
  productType: z
    .enum(['all', 'Thực phẩm bổ sung', 'Phụ kiện', 'Đồ tập', 'Nước uống'])
    .default('all'),
  sort: z.enum(['code', 'price_asc', 'price_desc']).default('code'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});

export type HqProductsListQuery = z.infer<typeof hqProductsListQuerySchema>;

export const productIdParamSchema = z.object({
  productId: z.string().trim().min(1).max(15),
});

export const createProductBodySchema = z.object({
  productId: z.string().trim().min(2).max(15).optional(),
  productName: z.string().trim().min(2, 'Tên sản phẩm tối thiểu 2 ký tự').max(150),
  productType: z
    .enum(['Thực phẩm bổ sung', 'Phụ kiện', 'Đồ tập', 'Nước uống'])
    .default('Phụ kiện'),
  unitPrice: z.coerce.number().positive('Đơn giá phải lớn hơn 0'),
});

export type CreateProductBody = z.infer<typeof createProductBodySchema>;

export const updateProductBodySchema = z.object({
  productName: z.string().trim().min(2).max(150).optional(),
  productType: z.enum(['Thực phẩm bổ sung', 'Phụ kiện', 'Đồ tập', 'Nước uống']).optional(),
  unitPrice: z.coerce.number().positive().optional(),
});

export type UpdateProductBody = z.infer<typeof updateProductBodySchema>;

export const tierIdParamSchema = z.object({
  tierId: z.string().trim().min(2).max(10),
});

export const updateTierBodySchema = z
  .object({
    spendThreshold: z.coerce.number().min(0, 'Ngưỡng chi tiêu không được âm'),
    discountRate: z.coerce.number().min(0).max(1).optional(),
    discountPercent: z.coerce.number().min(0).max(100).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.discountRate === undefined && data.discountPercent === undefined) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['discountRate'],
        message: 'Cần truyền discountRate (0..1) hoặc discountPercent (0..100)',
      });
    }
  });

export type UpdateTierBody = z.infer<typeof updateTierBodySchema>;

// ============================================================================
// 3. HQ Staff & Transfers Schemas (hq-hr-transfers)
// ============================================================================
const STAFF_ROLES = ['HLV', 'Lễ tân', 'Quản lý chi nhánh', 'Nhân viên bán hàng'] as const;

function normalizeStaffRoleInput(val: string): (typeof STAFF_ROLES)[number] {
  const v = val.trim();
  if (v === 'Huấn luyện viên' || v === 'HLV') return 'HLV';
  if (v === 'Lễ tân') return 'Lễ tân';
  if (v === 'Nhân viên bán hàng' || v === 'NVBH') return 'Nhân viên bán hàng';
  if (v === 'Quản lý chi nhánh') return 'Quản lý chi nhánh';
  return v as 'HLV';
}

export const hqStaffListQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  branchId: z.string().trim().max(10).default('all'),
  role: z
    .enum([
      'all',
      'HLV',
      'Huấn luyện viên',
      'Lễ tân',
      'Nhân viên bán hàng',
      'Lễ tân / NVBH',
      'Quản lý chi nhánh',
    ])
    .default('all'),
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});

export type HqStaffListQuery = z.infer<typeof hqStaffListQuerySchema>;

export const hqTransferHistoryQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  staffId: z.string().trim().max(15).optional(),
  branchId: z.string().trim().max(10).default('all'),
  fromDate: z.string().regex(ISO_DATE_RE, 'fromDate must be YYYY-MM-DD').optional(),
  toDate: z.string().regex(ISO_DATE_RE, 'toDate must be YYYY-MM-DD').optional(),
  status: z.enum(['all', 'active', 'ended']).default('all'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type HqTransferHistoryQuery = z.infer<typeof hqTransferHistoryQuerySchema>;

export const staffIdParamSchema = z.object({
  staffId: z.string().trim().min(1).max(15),
});

export const createStaffBodySchema = z.object({
  staffId: z.string().trim().min(2).max(15).optional(),
  branchId: z.string().trim().min(2).max(10),
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(100),
  phone: z
    .string()
    .transform(normalizePhone)
    .refine((v) => PHONE_CLEAN_RE.test(v), 'Số điện thoại phải gồm 10-11 chữ số bắt đầu bằng 0'),
  email: z.string().trim().email('Email không hợp lệ').max(100).nullable().optional(),
  cccd: z
    .string()
    .trim()
    .refine((v) => CCCD_RE.test(v), 'CCCD phải gồm đúng 12 chữ số'),
  gender: z.enum(['Nam', 'Nữ']).nullable().optional(),
  birthDate: z.string().regex(ISO_DATE_RE, 'birthDate phải là YYYY-MM-DD').nullable().optional(),
  address: z.string().trim().max(255).nullable().optional(),
  role: z
    .string()
    .transform(normalizeStaffRoleInput)
    .refine((v) => (STAFF_ROLES as readonly string[]).includes(v), 'Chức vụ không hợp lệ'),
  baseSalary: z.coerce.number().min(0, 'Lương cơ bản không được âm').default(8_000_000),
  startDate: z.string().regex(ISO_DATE_RE, 'startDate phải là YYYY-MM-DD').optional(),
});

export type CreateStaffBody = z.infer<typeof createStaffBodySchema>;

export const updateStaffBodySchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  phone: z
    .string()
    .transform(normalizePhone)
    .refine((v) => PHONE_CLEAN_RE.test(v), 'Số điện thoại phải gồm 10-11 chữ số bắt đầu bằng 0')
    .optional(),
  email: z.string().trim().email().max(100).nullable().optional(),
  gender: z.enum(['Nam', 'Nữ']).nullable().optional(),
  birthDate: z.string().regex(ISO_DATE_RE).nullable().optional(),
  address: z.string().trim().max(255).nullable().optional(),
  baseSalary: z.coerce.number().min(0).optional(),
});

export type UpdateStaffBody = z.infer<typeof updateStaffBodySchema>;

export const transferStaffBodySchema = z.object({
  toBranchId: z.string().trim().min(2).max(10),
  newRole: z
    .string()
    .transform(normalizeStaffRoleInput)
    .refine((v) => (STAFF_ROLES as readonly string[]).includes(v), 'Chức vụ mới không hợp lệ')
    .optional(),
  effectiveDate: z.string().regex(ISO_DATE_RE, 'Ngày hiệu lực phải theo định dạng YYYY-MM-DD').optional(),
});

export type TransferStaffBody = z.infer<typeof transferStaffBodySchema>;

// ============================================================================
// 4. HQ Payroll & PT Commission Schemas (hq-payroll-commission)
// ============================================================================
export const hqPayrollQuerySchema = z.object({
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  half: z.enum(['full', 'h1', 'h2']).default('full'),
  branchId: z.string().trim().max(10).default('all'),
  role: z
    .enum([
      'all',
      'HLV',
      'Huấn luyện viên',
      'Lễ tân',
      'Nhân viên bán hàng',
      'Lễ tân / NVBH',
      'Quản lý chi nhánh',
    ])
    .default('all'),
  search: z.string().trim().max(100).optional(),
  commissionRate: z.coerce.number().positive().default(50_000),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});

export type HqPayrollQuery = z.infer<typeof hqPayrollQuerySchema>;

export const hqPayrollCommissionsQuerySchema = z.object({
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  half: z.enum(['full', 'h1', 'h2']).default('full'),
  branchId: z.string().trim().max(10).default('all'),
  trainerSearch: z.string().trim().max(100).optional(),
  status: z.enum(['all', 'eligible', 'ineligible']).default('all'),
  commissionRate: z.coerce.number().positive().default(50_000),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
});

export type HqPayrollCommissionsQuery = z.infer<typeof hqPayrollCommissionsQuerySchema>;

export const hqPayrollStaffDetailQuerySchema = z.object({
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  half: z.enum(['full', 'h1', 'h2']).default('full'),
  commissionRate: z.coerce.number().positive().default(50_000),
});

export type HqPayrollStaffDetailQuery = z.infer<typeof hqPayrollStaffDetailQuerySchema>;

export const hqPayrollReconcileBodySchema = z.object({
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  commissionRate: z.coerce.number().positive().default(50_000),
});

export type HqPayrollReconcileBody = z.infer<typeof hqPayrollReconcileBodySchema>;

export const hqPayrollExportQuerySchema = z.object({
  type: z.enum(['summary', 'commissions', 'branches']).default('summary'),
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  half: z.enum(['full', 'h1', 'h2']).default('full'),
  branchId: z.string().trim().max(10).default('all'),
  commissionRate: z.coerce.number().positive().default(50_000),
});

export type HqPayrollExportQuery = z.infer<typeof hqPayrollExportQuerySchema>;
