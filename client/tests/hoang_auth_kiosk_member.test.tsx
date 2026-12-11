import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../src/app/router';
import { AuthProvider } from '../src/contexts/AuthContext';
import { authApi } from '../src/services/authApi';
import { authStorage } from '../src/services/authStorage';
import { checkinApi } from '../src/services/checkinApi';
import { memberPortalApi } from '../src/services/memberPortalApi';
import { ROLES } from '../src/types/auth.types';

describe('Hoang Module — Auth, Kiosk & Member Portal UI', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('LoginPage renders Stitch login/register tabs and submits credentials', async () => {
    const loginSpy = vi.spyOn(authApi, 'login').mockResolvedValue({
      success: true,
      data: {
        accessToken: 'jwt-member',
        user: { userId: 'HV00001', role: ROLES.MEMBER, displayName: 'Nguyễn Minh Anh' },
      },
    });
    vi.spyOn(memberPortalApi, 'getOverview').mockResolvedValue({
      success: true,
      data: {
        profile: {
          maHoiVien: 'HV00001',
          hoTen: 'Nguyễn Minh Anh',
          sdt: '0901234567',
          email: 'minhanh@fitnesslife.vn',
          cccd: '079095001234',
          gioiTinh: 'Nữ',
          ngaySinh: '1995-05-12',
          ngayDangKy: '2026-01-01',
          tongChiTieuNam: 12000000,
          diemTichLuy: 120,
          maHang: 'GOLD',
          tenHang: 'Gold',
          tyLeChietKhau: 0.05,
          nextTier: null,
        },
        activePackages: [],
        upcomingAppointments: [],
        recentCheckins: [],
      },
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <AppRouter />
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(screen.getByText('Chào mừng trở lại FitnessLife')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'minhanh@fitnesslife.vn' } });
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'Password123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập', exact: true }));

    await waitFor(() => {
      expect(loginSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByText(/Chào buổi sáng, Nguyễn Minh Anh!/i)).toBeTruthy();
    });
  });

  it('KioskCheckinPage executes sp_checkin flow', async () => {
    authStorage.setSession({
      accessToken: 'kiosk-jwt',
      user: { userId: 'KIOSK-01', role: ROLES.KIOSK, branchId: 'CN01', displayName: 'Kiosk CN01' },
    });

    vi.spyOn(checkinApi, 'getOccupancy').mockResolvedValue({
      success: true,
      data: {
        maChiNhanh: 'CN01',
        tenChiNhanh: 'FitnessLife Quận 1',
        trangThai: 'Đang hoạt động',
        gioMoCua: '05:30:00',
        gioDongCua: '22:30:00',
        sucChua: 200,
        activeCount: 15,
        occupancyRate: 7.5,
        activeSessions: [],
      },
    });
    const ciSpy = vi.spyOn(checkinApi, 'checkIn').mockResolvedValue({
      success: true,
      data: {
        maCheckIn: 'CI_777',
        maHoiVien: 'HV00001',
        maChiNhanh: 'CN01',
        code: 'CHECKIN_OK',
        message: 'Check-in thành công',
        thoiGian: '2026-12-09T09:00:00.000Z',
        member: { maHoiVien: 'HV00001', hoTen: 'Nguyễn Minh Anh', maHang: 'GOLD', tenHang: 'Gold' },
        occupancy: { activeCount: 16, sucChua: 200, occupancyRate: 8 },
      },
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/kiosk']}>
          <AppRouter />
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByText(/Hiện diện: 15\/200/)).toBeTruthy());
    fireEvent.change(screen.getByLabelText('Mã hội viên'), { target: { value: 'HV00001' } });
    fireEvent.change(screen.getByLabelText('4 số cuối SĐT hoặc CCCD'), { target: { value: '1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tra cứu hội viên' }));

    await waitFor(() => {
      expect(ciSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Nguyễn Minh Anh')).toBeTruthy();
    });
  });

  it('MemberStorePage renders packages, cart, and VNPay/Card online checkout', async () => {
    authStorage.setSession({
      accessToken: 'member-jwt',
      user: { userId: 'HV00001', role: ROLES.MEMBER, displayName: 'Nguyễn Minh Anh' },
    });

    vi.spyOn(memberPortalApi, 'getOverview').mockResolvedValue({
      success: true,
      data: {
        profile: {
          maHoiVien: 'HV00001',
          hoTen: 'Nguyễn Minh Anh',
          sdt: '0901234567',
          email: 'minhanh@fitnesslife.vn',
          cccd: '079095001234',
          gioiTinh: 'Nữ',
          ngaySinh: '1995-05-12',
          ngayDangKy: '2026-01-01',
          tongChiTieuNam: 12000000,
          diemTichLuy: 120,
          maHang: 'GOLD',
          tenHang: 'Gold',
          tyLeChietKhau: 0.05,
          nextTier: null,
        },
        activePackages: [],
        upcomingAppointments: [],
        recentCheckins: [],
      },
    });
    vi.spyOn(memberPortalApi, 'getStoreCatalog').mockResolvedValue({
      success: true,
      data: {
        branch: { maChiNhanh: 'CN01', tenChiNhanh: 'FitnessLife Quận 1', trangThai: 'Đang hoạt động' },
        branches: [{ maChiNhanh: 'CN01', tenChiNhanh: 'FitnessLife Quận 1', trangThai: 'Đang hoạt động' }],
        packages: [
          {
            maGoi: 'GOI_GYM_3M',
            tenGoi: 'Gói Gym Tiêu Chuẩn 3 tháng',
            phanLoaiDichVu: 'Gym',
            thoiHanSuDung: 90,
            donGiaNiemYet: 1800000,
            soBuoiPT: null,
            trangThaiTaiChiNhanh: 'Đang hoạt động',
          },
        ],
        products: [],
      },
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/member/plans']}>
          <AppRouter />
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByText('Gói Gym Tiêu Chuẩn 3 tháng')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Thêm vào giỏ' }));
    fireEvent.click(screen.getByRole('button', { name: /Giỏ hàng/ }));
    expect(screen.getByRole('button', { name: 'Tiến hành thanh toán' })).toBeTruthy();
  });

  it('MemberPtBookingPage and MemberHistoryReviewsPage render cleanly', async () => {
    authStorage.setSession({
      accessToken: 'member-jwt',
      user: { userId: 'HV00001', role: ROLES.MEMBER, displayName: 'Nguyễn Minh Anh' },
    });

    vi.spyOn(memberPortalApi, 'getPtOptions').mockResolvedValue({
      success: true,
      data: {
        branches: [{ maChiNhanh: 'CN01', tenChiNhanh: 'FitnessLife Quận 1', ptServiceStatus: 'Đang hoạt động' }],
        packages: [
          {
            maDangKy: 'DK_PT_1',
            maGoi: 'GOI_PT_12',
            tenGoi: 'Gói PT 1-1 (12 buổi)',
            phanLoaiDichVu: 'PT 1-1',
            ngayBatDau: '2026-12-01',
            ngayKetThuc: '2027-03-01',
            trangThai: 'Đang hiệu lực',
            soBuoiPTConLai: 10,
          },
        ],
        trainers: [{ maNhanVien: 'NV_PT_01', maChiNhanh: 'CN01', hoTen: 'Trần Đức Huy' }],
      },
    });
    vi.spyOn(memberPortalApi, 'getPtHistory').mockResolvedValue({
      success: true,
      data: [
        {
          maLichHen: 'LH_101',
          maDangKy: 'DK_PT_1',
          maChiNhanh: 'CN01',
          tenChiNhanh: 'FitnessLife Quận 1',
          maNhanVien: 'NV_PT_01',
          tenHlv: 'Trần Đức Huy',
          ngayTap: '2026-12-05',
          batDau: '09:00',
          ketThuc: '10:00',
          trangThai: 'Đã hoàn thành',
          diemDanhGia: null,
          nhanXet: null,
          canReview: true,
        },
      ],
    });
    vi.spyOn(memberPortalApi, 'getCheckinHistory').mockResolvedValue({
      success: true,
      data: [],
      meta: { page: 1, limit: 10, total: 0 },
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/member/history']}>
          <AppRouter />
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(screen.getByRole('heading', { name: 'Lịch sử & đánh giá' })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Lịch sử tập PT' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Viết đánh giá' })).toBeTruthy());
  });
});

