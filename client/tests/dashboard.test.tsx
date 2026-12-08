import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../src/app/router';
import { AuthProvider } from '../src/contexts/AuthContext';
import { authStorage } from '../src/services/authStorage';
import { ROLES } from '../src/types/auth.types';

function renderBranchDashboard() {
  authStorage.setSession({
    accessToken: 'test-token',
    user: {
      userId: 'NV001',
      role: ROLES.BRANCH_MANAGER,
      branchId: 'CN01',
      branchName: 'Test Branch',
      displayName: 'Test Manager',
    },
  });

  render(
    <StrictMode>
      <AuthProvider>
        <MemoryRouter initialEntries={['/branch-manager']}>
          <AppRouter />
        </MemoryRouter>
      </AuthProvider>
    </StrictMode>,
  );
}

function response(payload: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  } as Response;
}

describe('Branch Manager dashboard', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('loads dashboard metrics and check-in rows from the branch overview API', async () => {
    const date = new Date();
    const selectedDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const fetchMock = vi.fn().mockResolvedValue(
      response({
        success: true,
        data: {
          branchId: 'CN01',
          date: selectedDate,
          occupancyDate: selectedDate,
          maxCapacity: 200,
          currentActiveMembers: 1,
          revenueSeries: [{ date: selectedDate, revenue: '150000' }],
          hourlyOccupancy: [
            { hourSlot: '08:00', activeMembers: '12', maxCapacity: 200, occupancyRate: '6.0' },
            { hourSlot: '09:00', activeMembers: '24', maxCapacity: 200, occupancyRate: '12.0' },
          ],
          checkInsToday: [
            {
              macheckin: 'CI001',
              mahoivien: 'HV001',
              hoten: 'Test Member',
              tenhang: 'Gold',
              thoigianvao: '2026-12-07T08:15:00.000Z',
              thoigianra: null,
            },
          ],
        },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    renderBranchDashboard();

    expect(await screen.findByText('Doanh thu theo ngày')).toBeTruthy();
    expect(screen.getByText('Test Member')).toBeTruthy();
    expect(screen.getByText('Gold')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Doanh thu mỗi ngày, đơn vị triệu đồng.' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Biểu đồ tỷ lệ lấp đầy từ 06:00 đến 22:00' })).toBeTruthy();
    expect(fetchMock.mock.calls[0]?.[0]).toContain('/dashboard/overview?date=');
    expect(fetchMock.mock.calls[0]?.[0]).toContain('revenueFrom=');
    expect(fetchMock.mock.calls[0]?.[0]).toContain('occupancyDate=');
    const requestInit = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
    expect(new Headers(requestInit?.headers).get('Authorization')).toBe('Bearer test-token');
  });

  it('applies a previous-month custom date range without reading a cleared event target', async () => {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastDayOfPreviousMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    const customStart = `${previousMonth.getFullYear()}-${String(previousMonth.getMonth() + 1).padStart(2, '0')}-01`;
    const customEnd = `${lastDayOfPreviousMonth.getFullYear()}-${String(lastDayOfPreviousMonth.getMonth() + 1).padStart(2, '0')}-${String(lastDayOfPreviousMonth.getDate()).padStart(2, '0')}`;
    const fetchMock = vi.fn().mockResolvedValue(
      response({
        success: true,
        data: {
          branchId: 'CN01',
          date: today,
          occupancyDate: today,
          maxCapacity: 200,
          currentActiveMembers: 0,
          revenueSeries: [],
          hourlyOccupancy: [],
          checkInsToday: [],
        },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    renderBranchDashboard();
    await screen.findByText('Doanh thu theo ngày');

    fireEvent.click(screen.getByRole('button', { name: 'Khoảng thời gian tùy chỉnh' }));
    fireEvent.change(screen.getByLabelText('Từ ngày'), {
      target: { value: customStart },
    });
    fireEvent.change(screen.getByLabelText('Đến ngày'), {
      target: { value: customEnd },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng' }));

    await waitFor(() => {
      const requestUrl = String(fetchMock.mock.calls.at(-1)?.[0]);
      expect(requestUrl).toContain(`revenueFrom=${customStart}`);
      expect(requestUrl).toContain(`revenueTo=${customEnd}`);
    });
  });

  it('shows an explicit retryable error when the dashboard API fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        response(
          {
            success: false,
            error: { code: 'DATABASE_UNAVAILABLE', message: 'Database is unavailable' },
          },
          503,
        ),
      ),
    );

    renderBranchDashboard();

    expect(await screen.findByText('Database is unavailable')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
  });

  it('clears stale auth state and returns to login after an unauthorized response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        response(
          {
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Missing or invalid authorization token' },
          },
          401,
        ),
      ),
    );

    renderBranchDashboard();

    expect(await screen.findByRole('button', { name: 'Enter Branch Manager' })).toBeTruthy();
    expect(authStorage.getSession()).toBeNull();
  });
});
