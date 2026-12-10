import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../src/contexts/AuthContext';
import { CompleteProfilePage } from '../src/pages/auth/CompleteProfilePage';
import { NotFoundPage, UnauthorizedPage } from '../src/pages/errors/ErrorPages';
import { authApi } from '../src/services/authApi';
import { authStorage } from '../src/services/authStorage';
import { ROLES } from '../src/types/auth.types';
import { parseMemberQrPayload } from '../src/utils/qrPayload';

describe('Hoang Remediation — Complete Profile, Kiosk QR & Vietnamese ErrorPages', () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('F-REV-05: CompleteProfilePage submits profile and redirects to /member', async () => {
    authStorage.setSession({
      accessToken: 'jwt-token',
      profileCompleted: false,
      user: {
        userId: 'TK_NEW_01',
        role: ROLES.MEMBER,
        displayName: 'Nguyễn Minh',
      },
    });

    const spy = vi.spyOn(authApi, 'completeProfile').mockResolvedValue({
      success: true,
      data: { maHoiVien: 'HV9999', hoTen: 'Nguyễn Minh Anh' },
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/complete-profile']}>
          <Routes>
            <Route path="/complete-profile" element={<CompleteProfilePage />} />
            <Route path="/member" element={<div>Member Overview Target</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    fireEvent.change(screen.getByLabelText(/Họ và tên/i), {
      target: { value: 'Nguyễn Minh Anh' },
    });
    fireEvent.change(screen.getByLabelText(/Số điện thoại/i), {
      target: { value: '0901234567' },
    });
    fireEvent.change(screen.getByLabelText(/Số CCCD/i), {
      target: { value: '079200012345' },
    });
    fireEvent.change(screen.getByLabelText(/Ngày sinh/i), {
      target: { value: '1998-05-12' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Hoàn tất & tiếp tục/i }));

    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith({
        hoTen: 'Nguyễn Minh Anh',
        sdt: '0901234567',
        cccd: '079200012345',
        gioiTinh: 'Nam',
        ngaySinh: '1998-05-12',
      });
    });

    await waitFor(() => {
      expect(screen.getByText('Member Overview Target')).toBeTruthy();
    });
    expect(authStorage.getSession()?.profileCompleted).toBe(true);
    expect(authStorage.getSession()?.user.memberId).toBe('HV9999');
  });

  it('F-REV-11: parseMemberQrPayload validates supported QR formats and rejects invalid ones', () => {
    expect(parseMemberQrPayload('HV0001')).toBe('HV0001');
    expect(parseMemberQrPayload('{"maHoiVien":"HV0002"}')).toBe('HV0002');
    expect(parseMemberQrPayload('fitnesslife://member/HV0003')).toBe('HV0003');
    expect(parseMemberQrPayload('https://evil.example.com/?x=1')).toBeNull();
    expect(parseMemberQrPayload('')).toBeNull();
  });

  it('F-REV-12: ErrorPages render Vietnamese headings and actions', () => {
    render(
      <MemoryRouter>
        <UnauthorizedPage />
        <NotFoundPage />
      </MemoryRouter>,
    );
    expect(screen.getByText('403 — Không có quyền truy cập')).toBeTruthy();
    expect(screen.getByText('404 — Không tìm thấy trang')).toBeTruthy();
    expect(screen.getByText('Quay lại đăng nhập')).toBeTruthy();
  });
});

