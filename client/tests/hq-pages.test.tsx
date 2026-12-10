import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../src/app/router';
import { AuthProvider } from '../src/contexts/AuthContext';
import { authStorage } from '../src/services/authStorage';
import { ROLES } from '../src/types/auth.types';

function renderHqRoute(path: string) {
  authStorage.setSession({
    accessToken: 'jwt-hq-test',
    user: {
      userId: 'HQ001',
      role: ROLES.HEADQUARTERS,
      displayName: 'Ban Giám đốc',
    },
  });

  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRouter />
      </MemoryRouter>
    </AuthProvider>,
  );
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify({ success: true, data }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Headquarters (Ban Giám đốc) Frontend Pages', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('renders HqOverviewPage (/hq) via /reports/hq/overview including UNRANKED ("Chưa có hạng") tier distribution', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.url;
      if (url.includes('/reports/hq/overview')) {
        return jsonResponse({
          period: {
            type: 'this_month',
            from: '2026-12-01',
            to: '2026-12-11',
            label: 'Tháng 12/2026 (01/12 – 11/12/2026)',
            rangeLabel: '01/12/2026 – 11/12/2026',
            source: 'live_table',
          },
          kpis: {
            totalRevenue: 1_850_000_000,
            totalInvoices: 412,
            totalMembers: 75000,
            rankedMembers: 41389,
            unrankedMembers: 33611,
            totalCheckins: 12800,
            currentlyTraining: 310,
            totalCapacity: 2400,
            systemOccupancyPct: 12.9,
            activeBranches: 12,
            totalBranches: 12,
          },
          branchRevenues: [
            {
              rank: 1,
              branchId: 'CN01',
              shortCode: 'CN01',
              branchName: 'Chi nhánh Quận 1',
              status: 'Đang hoạt động',
              capacity: 200,
              revenue: 320_000_000,
              invoiceCount: 82,
              checkinCount: 1650,
              currentlyTraining: 42,
              revenueSharePct: 17.3,
            },
          ],
          tierDistribution: {
            totalMembers: 75000,
            items: [
              { tierCode: 'UNRANKED', tierName: 'Chưa có hạng', memberCount: 33611, percentage: 44.8 },
              { tierCode: 'SILVER', tierName: 'Silver', memberCount: 33219, percentage: 44.3 },
              { tierCode: 'GOLD', tierName: 'Gold', memberCount: 4217, percentage: 5.6 },
              { tierCode: 'PLATINUM', tierName: 'Platinum', memberCount: 3953, percentage: 5.3 },
            ],
          },
          topPackages6m: {
            windowFrom: '2026-06-11',
            windowTo: '2026-12-11',
            items: [
              {
                rank: 1,
                packageId: 'GDV01',
                packageName: 'Gói PT 1-1 VIP 30 Buổi',
                category: 'PT 1-1',
                soldCount: 120,
                revenue: 1_440_000_000,
                shareOfTopPct: 100,
              },
            ],
          },
          generatedAt: '2026-12-11T00:00:00Z',
        });
      }
      return jsonResponse({});
    });

    renderHqRoute('/hq');

    await waitFor(() => {
      expect(screen.getByText('Chi nhánh Quận 1')).toBeTruthy();
    });
    expect(fetchSpy).toHaveBeenCalled();
    expect(screen.getByText('Chưa có hạng')).toBeTruthy();
    expect(screen.getByText('Gói PT 1-1 VIP 30 Buổi')).toBeTruthy();
  });

  it('renders HqCatalogPage (/hq/catalog) and enforces read-only points policy on Tiers (UIDEC-04)', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.url;
      if (url.includes('/hq/catalog/summary')) {
        return jsonResponse({ branchesCount: 12, packagesCount: 16, productsCount: 24, tiersCount: 3 });
      }
      if (url.includes('/hq/branches')) {
        return jsonResponse({
          items: [
            {
              branchId: 'CN01',
              branchName: 'Chi nhánh Quận 1',
              status: 'Đang hoạt động',
              address: '123 Nguyễn Huệ',
              phone: '0901000001',
              openTime: '06:00',
              closeTime: '22:00',
              capacity: 200,
              referenced: true,
            },
          ],
          total: 1,
          page: 1,
          pageSize: 8,
          totalPages: 1,
        });
      }
      if (url.includes('/hq/tiers')) {
        return jsonResponse([
          {
            tierId: 'GOLD',
            tierName: 'Gold',
            spendThreshold: 15_000_000,
            discountRate: 0.05,
            discountPercent: 5,
            pointsPolicy: '100.000 VNĐ = 1 điểm (tính tự động khi thanh toán hóa đơn)',
            memberCount: 4217,
          },
        ]);
      }
      return jsonResponse({ items: [], total: 0, page: 1, pageSize: 8, totalPages: 1 });
    });

    renderHqRoute('/hq/catalog');

    await waitFor(() => {
      expect(screen.getByText('123 Nguyễn Huệ')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Hạng hội viên/i }));

    await waitFor(() => {
      expect(screen.getByText('Gold')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: /Chỉnh sửa/i }));
    expect(screen.getByTestId('readonly-points-policy').textContent).toContain('100.000 VNĐ = 1 điểm');
  });

  it('renders HqHrTransfersPage (/hq/hr-transfers) and HqPayrollPage (/hq/payroll) cleanly', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.url;
      if (url.includes('/hq/branches')) {
        return jsonResponse({
          items: [
            {
              branchId: 'CN01',
              branchName: 'Chi nhánh Quận 1',
              status: 'Đang hoạt động',
              address: '123 Nguyễn Huệ',
              phone: '0901000001',
              openTime: '06:00',
              closeTime: '22:00',
              capacity: 200,
              referenced: true,
            },
          ],
          total: 1,
          page: 1,
          pageSize: 50,
          totalPages: 1,
        });
      }
      if (url.includes('/hq/staff')) {
        return jsonResponse({
          kpis: { totalStaff: 180, trainersCount: 96, frontDeskCount: 72, managersCount: 12 },
          transferReferenceMonth: { month: 12, year: 2026 },
          items: [
            {
              staffId: 'NV001',
              fullName: 'Nguyễn Minh Quân',
              role: 'HLV',
              roleGroupLabel: 'Huấn luyện viên',
              branchId: 'CN01',
              branchName: 'Chi nhánh Quận 1',
              phone: '0903000001',
              email: 'quan@fitnesslife.vn',
              cccd: '079095000001',
              gender: 'Nam',
              birthDate: '1995-03-10',
              address: 'TP.HCM',
              baseSalary: 10_000_000,
              startDate: '2025-01-15',
              monthlyTransfers: 2,
              maxMonthlyTransfers: 5,
              remainingTransfers: 3,
              transferLimitReached: false,
            },
          ],
          total: 1,
          page: 1,
          pageSize: 8,
          totalPages: 1,
        });
      }
      if (url.includes('/hq/payroll')) {
        return jsonResponse({
          period: {
            month: 12,
            year: 2026,
            half: 'full',
            from: '2026-12-01',
            to: '2026-12-31',
            label: 'Tháng 12/2026',
            commissionRate: 50000,
          },
          kpis: {
            totalPayroll: 2_100_000_000,
            totalBaseSalary: 1_800_000_000,
            totalPtCommission: 300_000_000,
            staffCount: 180,
            completedPtSessions: 6000,
          },
          summary: {
            items: [
              {
                staffId: 'NV001',
                fullName: 'Nguyễn Minh Quân',
                role: 'HLV',
                currentBranchId: 'CN01',
                currentBranchName: 'Chi nhánh Quận 1',
                baseSalary: 10_000_000,
                completedSessions: 40,
                ptCommission: 2_000_000,
                totalIncome: 12_000_000,
                allocations: [],
              },
            ],
            total: 1,
            page: 1,
            pageSize: 8,
            totalPages: 1,
          },
          branchAllocations: [
            {
              branchId: 'CN01',
              branchName: 'Chi nhánh Quận 1',
              staffCount: 15,
              allocatedBaseSalary: 150_000_000,
              ptSessionsCount: 500,
              allocatedPtCommission: 25_000_000,
              totalBranchPayroll: 175_000_000,
            },
          ],
          calculatedAt: '2026-12-11T00:00:00Z',
        });
      }
      return jsonResponse({});
    });

    renderHqRoute('/hq/hr-transfers');
    await waitFor(() => {
      expect(screen.getByText('Nguyễn Minh Quân')).toBeTruthy();
      expect(screen.getByText('2/5 lượt')).toBeTruthy();
    });

    cleanup();
    renderHqRoute('/hq/payroll');
    await waitFor(() => {
      expect(screen.getByText('Bảng tổng hợp lương nhân sự')).toBeTruthy();
      expect(screen.getByText('Nguyễn Minh Quân')).toBeTruthy();
    });
  });
});
