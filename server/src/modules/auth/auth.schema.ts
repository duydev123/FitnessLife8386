import { z } from 'zod';
import { ROLES } from '../../types/roles.js';

export const loginSchema = z.object({
  identifier: z.string().trim().min(2, 'Email hoặc mã đăng nhập là bắt buộc'),
  password: z.string().min(4, 'Mật khẩu tối thiểu 4 ký tự'),
  role: z
    .enum([
      ROLES.MEMBER,
      ROLES.FRONT_DESK,
      ROLES.PERSONAL_TRAINER,
      ROLES.BRANCH_MANAGER,
      ROLES.HEADQUARTERS,
      ROLES.KIOSK,
    ])
    .optional(),
  branchId: z.string().trim().min(1).optional(),
});

export const registerSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ').max(100),
  password: z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự').max(128),
});

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(16, 'Mã xác thực không hợp lệ'),
});

export const completeProfileSchema = z.object({
  hoTen: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(100),
  sdt: z.string().trim().regex(/^0[0-9]{9,10}$/, 'Số điện thoại phải bắt đầu bằng 0 và gồm 10-11 chữ số'),
  cccd: z.string().trim().regex(/^[0-9]{12}$/, 'CCCD phải gồm đúng 12 chữ số'),
  gioiTinh: z.enum(['Nam', 'Nữ']),
  ngaySinh: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày sinh phải theo định dạng YYYY-MM-DD'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ').max(100),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, 'Token đặt lại mật khẩu không hợp lệ'),
  newPassword: z.string().min(8, 'Mật khẩu mới tối thiểu 8 ký tự').max(128),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().trim().min(16, 'Refresh token không hợp lệ'),
});

export const logoutSchema = z.object({
  sessionId: z.string().trim().min(1).optional(),
  refreshToken: z.string().trim().min(16).optional(),
});

export const googleLoginSchema = z.object({
  idToken: z.string().trim().min(10, 'Google ID token là bắt buộc'),
});

export const kioskAuthSchema = z.object({
  maThietBi: z.string().trim().min(2).max(20),
  deviceSecret: z.string().min(8).max(255),
});
