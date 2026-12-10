import type { UserRole } from '../../types/roles.js';

export interface LoginInput {
  identifier: string;
  password: string;
  role?: UserRole | undefined;
  branchId?: string | undefined;
}

export interface RegisterInput {
  email: string;
  password: string;
}

export interface VerifyEmailInput {
  token: string;
}

export interface CompleteProfileInput {
  hoTen: string;
  sdt: string;
  cccd: string;
  gioiTinh: 'Nam' | 'Nữ';
  ngaySinh: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ResetPasswordInput {
  token: string;
  newPassword: string;
}

export interface RefreshTokenInput {
  refreshToken: string;
}

export interface LogoutInput {
  sessionId?: string | undefined;
  refreshToken?: string | undefined;
}

export interface KioskAuthInput {
  maThietBi: string;
  deviceSecret: string;
}

export interface AuthSessionDto {
  accessToken: string;
  refreshToken?: string | undefined;
  sessionId?: string | undefined;
  profileCompleted?: boolean | undefined;
  user: {
    userId: string;
    accountId?: string | undefined;
    memberId?: string | undefined;
    staffId?: string | undefined;
    role: UserRole;
    branchId?: string | undefined;
    branchName?: string | undefined;
    displayName: string;
  };
}

export interface RegisterResultDto {
  maTaiKhoan: string;
  email: string;
  trangThai: string;
  emailVerificationRequired: boolean;
  emailServiceConfigured: boolean;
  message: string;
}
