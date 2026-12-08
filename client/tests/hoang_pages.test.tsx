import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../src/app/router';
import { AuthProvider } from '../src/contexts/AuthContext';
import { authStorage } from '../src/services/authStorage';
import { checkinApi } from '../src/services/checkinApi';
import { reportsApi } from '../src/services/reportsApi';
import { ROLES } from '../src/types/auth.types';

describe('Hoang Module Frontend Pages', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('KioskCheckinPage renders branch occupancy and executes check-in flow', async () => {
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
        activeCount: 18,
        occupancyRate: 9,
        activeSessions: [],
      },
    });

    const checkinSpy = vi.spyOn(checkinApi, 'checkIn').mockResolvedValue({
      success: true,
      data: {
        maCheckIn: 'CI_101',
        maHoiVien: 'HV00001',
        maChiNhanh: 'CN01',
        code: 'CHECKIN_OK',
        message: 'Check-in thành công',
        thoiGian: '2026-04-10T08:00:00.000Z',
        member: { maHoiVien: 'HV00001', hoTen: 'Nguyễn Minh Anh', maHang: 'GOLD', tenHang: 'Gold' },
        occupancy: { activeCount: 19, sucChua: 200, occupancyRate: 9.5 },
      },
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/kiosk']}>
          <AppRouter />
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Hiện diện: 18\/200/)).toBeTruthy();
    });

    const input = screen.getByLabelText('Mã hội viên');
    fireEvent.change(input, { target: { value: 'HV00001' } });
    fireEvent.click(screen.getByRole('button', { name: 'Check-in vào phòng' }));

    await waitFor(() => {
      expect(checkinSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Nguyễn Minh Anh')).toBeTruthy();
    });
  });

  it('FrontDeskCheckinPage renders shared check-in history table', async () => {
    authStorage.setSession({
      accessToken: 'fd-jwt',
      user: { userId: 'NV_LT_01', role: ROLES.FRONT_DESK, branchId: 'CN01', displayName: 'Lễ tân CN01' },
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
        activeCount: 10,
        occupancyRate: 5,
        activeSessions: [],
      },
    });

    vi.spyOn(checkinApi, 'getHistory').mockResolvedValue({
      success: true,
      data: [
        {
          maCheckIn: 'CI_202',
          maHoiVien: 'HV00002',
          hoTen: 'Trần Bảo Ngọc',
          maHang: 'PLATINUM',
          maChiNhanh: 'CN01',
          tenChiNhanh: 'FitnessLife Quận 1',
          thoiGianVao: '2026-04-10T07:30:00.000Z',
          thoiGianRa: null,
          cuaKiemSoat: 'Quầy lễ tân',
          thietBi: 'FrontDesk-POS',
        },
      ],
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/front-desk/checkin']}>
          <AppRouter />
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Trần Bảo Ngọc')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Check-out' })).toBeTruthy();
    });
  });

  it('BranchOverviewPage renders real KPIs and active check-in table', async () => {
    authStorage.setSession({
      accessToken: 'bm-jwt',
      user: { userId: 'NV_BM_01', role: ROLES.BRANCH_MANAGER, branchId: 'CN01', displayName: 'Quản lý CN01' },
    });

    vi.spyOn(reportsApi, 'getBranchOverview').mockResolvedValue({
      success: true,
      data: {
        branch: {
          maChiNhanh: 'CN01',
          tenChiNhanh: 'FitnessLife Quận 1',
          trangThai: 'Đang hoạt động',
          gioMoCua: '05:30:00',
          gioDongCua: '22:30:00',
          sucChua: 200,
          activeCheckins: 25,
          occupancyRate: 12.5,
        },
        kpis: {
          monthlyCheckins: 1450,
          uniqueMembersThisMonth: 410,
          monthlyRevenue: 350000000,
          activeMemberships: 520,
          lowStockCount: 3,
        },
        activeCheckins: [
          {
            maCheckIn: 'CI_303',
            maHoiVien: 'HV00005',
            hoTen: 'Lê Hoàng Nam',
            maHang: 'GOLD',
            thoiGianVao: '2026-04-10T09:00:00.000Z',
          },
        ],
        checkinTrend: [{ thang: '2026-04', soLuotCheckIn: 1450, soHoiVienDuyNhat: 410 }],
        revenueTrend: [{ thang: '2026-04', doanhThuThucThu: 350000000, soHoaDon: 180 }],
        channelSplit: [{ kenhLap: 'Quầy', doanhThuThucThu: 250000000, soHoaDon: 130 }],
      },
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/branch-manager']}>
          <AppRouter />
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Tổng quan chi nhánh')).toBeTruthy();
      expect(screen.getByText('25/200')).toBeTruthy();
      expect(screen.getByText('Lê Hoàng Nam')).toBeTruthy();
    });
  });

  it('HqOverviewPage renders system leaderboard and triggers MV refresh', async () => {
    authStorage.setSession({
      accessToken: 'hq-jwt',
      user: { userId: 'NV_HQ_01', role: ROLES.HEADQUARTERS, displayName: 'HQ Admin' },
    });

    vi.spyOn(reportsApi, 'getHqOverview').mockResolvedValue({
      success: true,
      data: {
        kpis: {
          totalBranches: 12,
          activeBranches: 12,
          totalActiveOccupancy: 340,
          totalCapacity: 2400,
          systemOccupancyRate: 14.2,
          monthlyCheckins: 18500,
          monthlyRevenue: 4200000000,
          totalMembers: 5000,
        },
        branchLeaderboard: [
          {
            maChiNhanh: 'CN01',
            tenChiNhanh: 'FitnessLife Quận 1',
            trangThai: 'Đang hoạt động',
            sucChua: 200,
            activeCheckins: 35,
            occupancyRate: 17.5,
            monthlyCheckins: 2100,
            monthlyRevenue: 520000000,
          },
        ],
        monthlyTrend: [{ thang: '2026-04', soLuotCheckIn: 18500, doanhThuThucThu: 4200000000 }],
        channelSplit: [
          { kenhLap: 'Online', doanhThuThucThu: 1200000000, soHoaDon: 600 },
          { kenhLap: 'Quầy', doanhThuThucThu: 3000000000, soHoaDon: 1400 },
        ],
      },
    });

    const refreshSpy = vi.spyOn(reportsApi, 'refreshMaterializedViews').mockResolvedValue({
      success: true,
      data: {
        refreshedViews: ['mv_thong_ke_checkin_thang', 'mv_doanh_thu_thang_chinhanh'],
        refreshedAt: '2026-04-10T10:00:00.000Z',
        durationMs: 125,
      },
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/hq']}>
          <AppRouter />
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Tổng quan toàn hệ thống')).toBeTruthy();
      expect(screen.getByText('FitnessLife Quận 1')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Làm mới Materialized Views' }));
    await waitFor(() => {
      expect(refreshSpy).toHaveBeenCalledTimes(1);
    });
  });
});

