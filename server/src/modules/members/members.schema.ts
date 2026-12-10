import { z } from 'zod';

const phoneRegex = /^0[0-9]{9,10}$/;
const cccdRegex = /^[0-9]{12}$/;
const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const listMembersQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  tier: z.enum(['all', 'UNRANKED', 'Silver', 'Gold', 'Platinum']).default('all'),
  packageStatus: z.enum(['all', 'active', 'expiring', 'expired', 'none']).default('all'),
  registeredRange: z.enum(['all', 'this_month', 'last_30_days', 'this_year']).default('all'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(6),
});

export const memberIdParamsSchema = z.object({
  memberId: z.string().trim().min(1).max(15),
});

export const createMemberBodySchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên phải có ít nhất 2 ký tự').max(100),
  phone: z.string().trim().regex(phoneRegex, 'Số điện thoại phải gồm 10–11 chữ số, bắt đầu bằng 0'),
  email: z.string().trim().email('Email không hợp lệ').max(100),
  nationalId: z.string().trim().regex(cccdRegex, 'CCCD phải gồm đúng 12 chữ số'),
  gender: z.enum(['Nam', 'Nữ']),
  birthDate: z.string().regex(isoDateRegex, 'Ngày sinh phải có dạng YYYY-MM-DD'),
});

export const updateMemberBodySchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên phải có ít nhất 2 ký tự').max(100).optional(),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, 'Số điện thoại phải gồm 10–11 chữ số, bắt đầu bằng 0')
    .optional(),
  email: z.string().trim().email('Email không hợp lệ').max(100).optional(),
  gender: z.enum(['Nam', 'Nữ']).optional(),
  birthDate: z.string().regex(isoDateRegex, 'Ngày sinh phải có dạng YYYY-MM-DD').optional(),
});

export type ListMembersQuery = z.infer<typeof listMembersQuerySchema>;
export type CreateMemberBody = z.infer<typeof createMemberBodySchema>;
export type UpdateMemberBody = z.infer<typeof updateMemberBodySchema>;
