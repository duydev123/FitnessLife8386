import { apiClient } from './apiClient';
import type { AuthSession, UserRole } from '../types/auth.types';

export interface RegisterResultDto {
  maTaiKhoan: string;
  email: string;
  trangThai: string;
  emailVerificationRequired: boolean;
  emailServiceConfigured: boolean;
  message: string;
}

export const authApi = {
  login: (payload: { identifier: string; password: string; role?: UserRole; branchId?: string }) =>
    apiClient.post<AuthSession>('/auth/login', payload),

  register: (payload: { email: string; password: string }) =>
    apiClient.post<RegisterResultDto>('/auth/register', payload),

  verifyEmail: (payload: { token: string }) =>
    apiClient.post<{ verified: boolean; accountId: string }>('/auth/verify-email', payload),

  resendVerification: (payload: { email: string }) =>
    apiClient.post<{ accepted: boolean; emailServiceConfigured: boolean; message: string }>(
      '/auth/resend-verification',
      payload,
    ),

  completeProfile: (payload: {
    hoTen: string;
    sdt: string;
    cccd: string;
    gioiTinh: 'Nam' | 'Nữ';
    ngaySinh: string;
  }) => apiClient.post<{ maHoiVien: string; hoTen: string; accessToken?: string }>('/auth/complete-profile', payload),

  forgotPassword: (payload: { email: string }) =>
    apiClient.post<{ accepted: boolean; emailServiceConfigured: boolean; message: string }>(
      '/auth/forgot-password',
      payload,
    ),

  resetPassword: (payload: { token: string; newPassword: string }) =>
    apiClient.post<{ reset: boolean }>('/auth/reset-password', payload),

  googleLogin: (idToken: string) =>
    apiClient.post<AuthSession>('/auth/google', { idToken }),

  kioskLogin: (payload: { maThietBi: string; deviceSecret: string }) =>
    apiClient.post<AuthSession>('/auth/kiosk-login', payload),

  logout: (payload: { sessionId?: string; refreshToken?: string }) =>
    apiClient.post<{ revoked: boolean }>('/auth/logout', payload),
};

