import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../src/contexts/AuthContext';
import { MemberMembershipsPage } from '../src/pages/member/MemberMembershipsPage';
import { MemberOverviewPage } from '../src/pages/member/MemberOverviewPage';
import { MemberPtBookingPage } from '../src/pages/member/MemberPtBookingPage';
import { authStorage } from '../src/services/authStorage';
import { memberPortalApi, type MemberOverviewDto } from '../src/services/memberPortalApi';
import { ROLES } from '../src/types/auth.types';

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function makePackage(index: number, daysLeft: number, isPt = false): MemberOverviewDto['activePackages'][number] {
  return {
    maDangKy: `DK_${index}`,
    maGoi: isPt ? 'GOI_PT' : 'GOI_GYM',
    tenGoi: isPt ? `Gói PT 1-1 #${index}` : `Gói Gym #${index}`,
    phanLoaiDichVu: isPt ? 'PT 1-1' : 'Gym',
    ngayBatDau: addDaysIso(-30),
    ngayKetThuc: addDaysIso(daysLeft),
    trangThai: daysLeft <= 0 ? 'Hết hạn' : 'Đang hiệu lực',
    soBuoiPTConLai: isPt ? 6 : null,
    soBuoiPTDaDat: isPt ? 2 : 0,
    soBuoiPTCoTheDat: isPt ? 4 : 0,
  };
}

function makeOverview(totalActive: number, packages: MemberOverviewDto['activePackages']): MemberOverviewDto {
  return {
    profile: {
      maHoiVien: 'HV0001',
      hoTen: 'Nguyễn Minh Anh',
      sdt: '0901234567',
      email: 'member@example.com',
      cccd: '079200012345',
      gioiTinh: 'Nữ',
      ngaySinh: '1995-05-12',
      ngayDangKy: '2026-01-01',
      tongChiTieuNam: 12000000,
      diemTichLuy: 300,
      maHang: 'GOLD',
      tenHang: 'Gold',
      tyLeChietKhau: 0.05,
      nextTier: null,
    },
    activePackages: packages.slice(0, 3),
    activePackagesTotal: totalActive,
    upcomingAppointments: [],
    recentCheckins: [],
  };
}

describe('Member Overview & My Memberships (0, 1, 3, 4, 10, 20 packages)', () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  function setupAuth() {
    authStorage.setSession({
      accessToken: 'tok',
      user: { userId: 'TK1', role: ROLES.MEMBER, displayName: 'Nguyễn Minh Anh' },
    });
  }

  it.each([0, 1, 3])('Overview with %i active packages hides "Xem tất cả gói tập"', async (count) => {
    setupAuth();
    const pkgs = Array.from({ length: count }, (_, i) => makePackage(i + 1, 30 + i, false));
    vi.spyOn(memberPortalApi, 'getOverview').mockResolvedValue({
      success: true,
      data: makeOverview(count, pkgs),
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/member']}>
          <MemberOverviewPage />
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(`${count} đang hiệu lực`)).toBeTruthy();
    });
    expect(screen.queryByRole('button', { name: /Xem tất cả gói tập/i })).toBeNull();
  });

  it.each([4, 10, 20])(
    'Overview with %i active packages caps at 3 cards, shows total, and shows "Xem tất cả gói tập"',
    async (count) => {
      setupAuth();
      const pkgs = Array.from({ length: count }, (_, i) => makePackage(i + 1, 20 + i, i === 0));
      vi.spyOn(memberPortalApi, 'getOverview').mockResolvedValue({
        success: true,
        data: makeOverview(count, pkgs),
      });

      render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/member']}>
            <Routes>
              <Route path="/member" element={<MemberOverviewPage />} />
              <Route path="/member/memberships" element={<div>My Memberships Target</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>,
      );

      await waitFor(() => {
        expect(screen.getByText(`${count} đang hiệu lực`)).toBeTruthy();
      });
      expect(screen.getByText('Gói PT 1-1 #1')).toBeTruthy();
      expect(screen.getByText('Gói Gym #2')).toBeTruthy();
      expect(screen.getByText('Gói Gym #3')).toBeTruthy();
      expect(screen.queryByText('Gói Gym #4')).toBeNull();

      const viewAll = screen.getByRole('button', { name: /Xem tất cả gói tập/i });
      fireEvent.click(viewAll);
      expect(screen.getByText('My Memberships Target')).toBeTruthy();
    },
  );

  it('Card semantics: 45-day PT package is "Đang hiệu lực" (not expiring soon) and Gym hides PT counts', async () => {
    setupAuth();
    const pkgs = [makePackage(1, 45, true), makePackage(2, 10, false)];
    vi.spyOn(memberPortalApi, 'getOverview').mockResolvedValue({
      success: true,
      data: makeOverview(2, pkgs),
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/member']}>
          <MemberOverviewPage />
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Gói PT 1-1 #1')).toBeTruthy();
    });
    // 45 days left -> Đang hiệu lực; 10 days left -> Sắp hết hạn
    expect(screen.getByText('Đang hiệu lực')).toBeTruthy();
    expect(screen.getByText('Sắp hết hạn')).toBeTruthy();
    // PT session counts appear once (for PT package only)
    expect(screen.getAllByText('Buổi còn lại').length).toBe(1);
    expect(screen.getByText('6 buổi')).toBeTruthy();
    expect(screen.getByText('2 buổi')).toBeTruthy();
    expect(screen.getByText('4 buổi')).toBeTruthy();
  });

  it('MemberMembershipsPage paginates 6 packages per page for 20 packages', async () => {
    setupAuth();
    const all20 = Array.from({ length: 20 }, (_, i) => makePackage(i + 1, 20 + i, i % 2 === 0));
    const spy = vi.spyOn(memberPortalApi, 'getMemberships').mockImplementation(async (params) => {
      const page = params?.page ?? 1;
      const limit = params?.limit ?? 6;
      const start = (page - 1) * limit;
      return {
        success: true,
        data: {
          items: all20.slice(start, start + limit),
          total: 20,
          summary: { active: 20, expiringSoon: 0, totalBookablePtSessions: 40 },
        },
      };
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/member/memberships']}>
          <MemberMembershipsPage />
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Gói PT 1-1 #1')).toBeTruthy();
    });
    expect(screen.getByText('Trang 1 / 4')).toBeTruthy();
    expect(screen.queryByText('Gói PT 1-1 #7')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Sau/i }));
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith(expect.objectContaining({ page: 2, limit: 6 }));
    });
    expect(screen.getByText('Trang 2 / 4')).toBeTruthy();
  });
});

describe('MemberPtBookingPage — Reschedule flow', () => {
  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('opens reschedule mode from appointment detail and submits sp_doi_lich_hen_pt payload', async () => {
    authStorage.setSession({
      accessToken: 'tok',
      user: { userId: 'TK1', role: ROLES.MEMBER, displayName: 'Nguyễn Minh Anh' },
    });

    const futureDate = addDaysIso(3);
    vi.spyOn(memberPortalApi, 'getPtOptions').mockResolvedValue({
      success: true,
      data: {
        branches: [{ maChiNhanh: 'CN01', tenChiNhanh: 'Quận 1 — Lê Lợi', diaChi: '68 Lê Lợi' }],
        trainers: [{ maNhanVien: 'NV01', hoTen: 'Trần Đức Huy', maChiNhanh: 'CN01' }],
        packages: [{ maDangKy: 'DK_PT_1', tenGoi: 'Gói PT 1-1', ngayKetThuc: addDaysIso(30), soBuoiPTConLai: 6 }],
      },
    });
    vi.spyOn(memberPortalApi, 'getPtHistory').mockResolvedValue({
      success: true,
      data: [
        {
          maLichHen: 'LH_TEST_01',
          maDangKy: 'DK_PT_1',
          maChiNhanh: 'CN01',
          tenChiNhanh: 'Quận 1 — Lê Lợi',
          maNhanVien: 'NV01',
          tenHlv: 'Trần Đức Huy',
          ngayTap: futureDate,
          batDau: '09:00',
          ketThuc: '10:00',
          trangThai: 'Đã đặt',
          diemDanhGia: null,
          nhanXet: null,
          canReview: false,
        },
      ],
    });
    vi.spyOn(memberPortalApi, 'getPtSlots').mockResolvedValue({
      success: true,
      data: [
        { batDau: '09:00', ketThuc: '10:00', available: false },
        { batDau: '14:00', ketThuc: '15:00', available: true },
      ],
    });
    const rescheduleSpy = vi.spyOn(memberPortalApi, 'reschedulePt').mockResolvedValue({
      success: true,
      data: { updated: true },
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/member/pt-booking']}>
          <MemberPtBookingPage />
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'Lịch hẹn của tôi' })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('tab', { name: 'Lịch hẹn của tôi' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Chi tiết' })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Chi tiết' }));

    const rescheduleBtn = await screen.findByRole('button', { name: 'Đổi lịch' });
    fireEvent.click(rescheduleBtn);

    const newSlotBtn = await screen.findByRole('button', { name: '14:00 – 15:00' });
    fireEvent.click(newSlotBtn);

    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

    await waitFor(() => {
      expect(rescheduleSpy).toHaveBeenCalledWith('LH_TEST_01', {
        maChiNhanh: 'CN01',
        maNhanVien: 'NV01',
        ngayTap: futureDate,
        batDau: '14:00',
        ketThuc: '15:00',
      });
    });
  });
});

