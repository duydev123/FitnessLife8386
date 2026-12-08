import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRouter } from '../src/app/router';
import { AuthProvider } from '../src/contexts/AuthContext';
import { authStorage } from '../src/services/authStorage';
import { ROLES } from '../src/types/auth.types';

function renderBranchPage(path: string) {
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
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRouter />
      </MemoryRouter>
    </AuthProvider>,
  );
}

function response(data: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => ({ success: true, data }),
  } as Response;
}

describe('Branch Manager feature pages', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('loads invoices, opens line-item details, and submits a cancellation reason', async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      if (url.includes('/invoices/INV001')) {
        return response({
          invoiceId: 'INV001',
          branchId: 'CN01',
          branchName: 'Test Branch',
          memberId: 'HV001',
          memberName: 'Test Member',
          memberPhone: '0900000000',
          memberEmail: 'member@example.com',
          staffId: 'NV001',
          staffName: 'Test Staff',
          channel: 'Offline',
          paymentMethod: 'Tiền mặt',
          subtotal: '100000',
          discount: '0',
          total: '100000',
          status: 'Đã thanh toán',
          createdAt: '2026-01-15T10:00:00.000Z',
          cancelledAt: null,
          cancellationReason: null,
          items: [{ type: 'product', itemId: 'SP001', name: 'Nước uống', quantity: 1, unitPrice: '100000', total: '100000' }],
        });
      }
      return response([{
        invoiceId: 'INV001',
        branchId: 'CN01',
        memberId: 'HV001',
        memberName: 'Test Member',
        memberPhone: '0900000000',
        staffId: 'NV001',
        staffName: 'Test Staff',
        channel: 'Offline',
        paymentMethod: 'Tiền mặt',
        subtotal: '100000',
        discount: '0',
        total: '100000',
        status: 'Đã thanh toán',
        createdAt: '2026-01-15T10:00:00.000Z',
        cancelledAt: null,
        cancellationReason: null,
      }]);
    }));

    renderBranchPage('/branch-manager/invoices');

    expect(await screen.findByText('Test Member')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Chi tiết hóa đơn INV001' }));
    expect(await screen.findByText('Nước uống')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Hủy hóa đơn INV001' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Lý do hủy hóa đơn *' }), {
      target: { value: 'Yêu cầu của hội viên' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận hủy' }));

    await waitFor(() => {
      const request = calls.find((call) => call.init?.method === 'PATCH' && call.url.includes('/invoices/INV001/cancel'));
      expect(request).toBeTruthy();
      expect(JSON.parse(String(request?.init?.body))).toEqual({ reason: 'Yêu cầu của hội viên' });
    });
  });

  it('creates a multi-item stock transfer using current branch stock and an active destination', async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      if (url.includes('/inventory/stock')) {
        return response([{
          branchId: 'CN01',
          productId: 'SP001',
          productName: 'Nước uống',
          productType: 'Nước uống',
          unitPrice: '15000',
          quantity: 12,
          warningThreshold: 5,
          status: 'Bình thường',
        }]);
      }
      if (url.includes('/inventory/branches')) {
        return response([{ branchId: 'CN02', branchName: 'Chi nhánh 2', address: 'Quận 3' }]);
      }
      return response([]);
    }));

    renderBranchPage('/branch-manager/inventory');
    fireEvent.click(await screen.findByRole('button', { name: 'Lập phiếu chuyển kho' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Chi nhánh nhập *' }), { target: { value: 'CN02' } });
    fireEvent.change(screen.getByRole('combobox', { name: 'Chọn sản phẩm chuyển 1' }), { target: { value: 'SP001' } });
    fireEvent.change(screen.getByRole('spinbutton', { name: 'SL chuyển 1' }), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo phiếu' }));

    await waitFor(() => {
      const request = calls.find((call) => call.init?.method === 'POST' && call.url.includes('/inventory/transfers'));
      expect(request).toBeTruthy();
      expect(JSON.parse(String(request?.init?.body))).toEqual({
        fromBranchId: 'CN01',
        toBranchId: 'CN02',
        items: [{ productId: 'SP001', quantity: 3 }],
      });
    });
  });

  it('loads care lists and updates a branch service through its confirmation dialog', async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      if (url.includes('/member-care/lists')) {
        return response({
          expiringMembers: [{
            MaHoiVien: 'HV001',
            HoTen: 'Test Member',
            SDT: '0900000000',
            Email: 'member@example.com',
            TenHang: 'Gold',
            TenGoi: 'Gym 1 tháng',
            NgayKetThuc: '2026-01-30',
          }],
          inactiveMembers: [{
            MaHoiVien: 'HV002',
            HoTen: 'Inactive Member',
            SDT: '0910000000',
            Email: 'inactive@example.com',
            TenHang: 'Silver',
            TenGoi: 'Gym 3 tháng',
            NgayKetThuc: '2027-01-30',
            LanCuoiCheckIn: '2026-11-01T10:00:00.000Z',
          }],
        });
      }
      if (url.includes('/member-care/services/toggle')) return response({ branchId: 'CN01', serviceId: 'GOI001', isActive: false });
      if (url.includes('/member-care/services')) {
        return response([{ serviceId: 'GOI001', serviceName: 'Gym cơ bản', category: 'Gym', durationDays: 30, price: '500000', status: 'Đang hoạt động', updatedAt: '2026-01-01' }]);
      }
      return response({ branchId: 'CN01', month: '2026-01', trainers: [] });
    }));

    renderBranchPage('/branch-manager/member-care');
    expect(await screen.findByText('Test Member')).toBeTruthy();
    expect(within(screen.getByRole('complementary', { name: 'Primary navigation' })).getAllByRole('link')).toHaveLength(4);
    expect(screen.getByRole('columnheader', { name: 'Ngày hết hạn' })).toBeTruthy();
    expect(screen.getByRole('columnheader', { name: 'Check-in gần nhất' })).toBeTruthy();
    expect(screen.getByText('Dịch vụ đang hoạt động')).toBeTruthy();
    expect(screen.getByText('1/1')).toBeTruthy();
    expect(calls.find((call) => call.url.includes('/member-care/lists'))?.url)
      .toContain('expiringWithinDays=30&inactiveDays=14');
    fireEvent.click(screen.getByRole('button', { name: /Lâu ngày chưa quay lại/ }));
    expect(await screen.findByText('Inactive Member')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Trạng thái dịch vụ' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tạm ngừng' }));
    expect(await screen.findByRole('heading', { name: 'Xác nhận cập nhật trạng thái dịch vụ' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận' }));

    await waitFor(() => {
      const request = calls.find((call) => call.init?.method === 'PATCH' && call.url.includes('/member-care/services/toggle'));
      expect(request).toBeTruthy();
      expect(JSON.parse(String(request?.init?.body))).toEqual({ serviceId: 'GOI001', isActive: false });
    });
  });
});
