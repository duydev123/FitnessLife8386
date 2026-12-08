import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppRouter } from '../src/app/router';
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  ErrorState,
  FormField,
  LoadingState,
  Modal,
  Select,
  TextInput,
} from '../src/components/ui';
import { AuthProvider } from '../src/contexts/AuthContext';
import { authStorage } from '../src/services/authStorage';
import { ROLES, type UserRole } from '../src/types/auth.types';

function renderWithRole(role: UserRole, path: string, branchId?: string) {
  authStorage.setSession({
    accessToken: `jwt-${role}`,
    user: {
      userId: `USER_${role}`,
      role,
      branchId,
      displayName: `Test ${role}`,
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

describe('Shared UI & Stitch Layout Synchronization', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('renders Stitch DashboardLayout across all 5 dashboard roles with ScaffoldPage intact', () => {
    const cases: Array<{ role: UserRole; path: string; branchId?: string }> = [
      { role: ROLES.MEMBER, path: '/member' },
      { role: ROLES.FRONT_DESK, path: '/front-desk', branchId: 'CN01' },
      { role: ROLES.PERSONAL_TRAINER, path: '/trainer', branchId: 'CN01' },
      { role: ROLES.BRANCH_MANAGER, path: '/branch-manager', branchId: 'CN01' },
      { role: ROLES.HEADQUARTERS, path: '/hq' },
    ];

    for (const c of cases) {
      renderWithRole(c.role, c.path, c.branchId);
      expect(screen.getByText('FitnessLife')).toBeTruthy();
      expect(screen.getAllByText('Đăng xuất').length).toBeGreaterThan(0);
      cleanup();
    }
  });

  it('renders Stitch KioskLayout for kiosk role', () => {
    renderWithRole(ROLES.KIOSK, '/kiosk', 'CN01');
    expect(screen.getByText('FitnessLife')).toBeTruthy();
    expect(screen.getByText('Kiosk tự động')).toBeTruthy();
    expect(screen.getByText('Đang hoạt động')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Thoát Kiosk/i })).toBeTruthy();
  });

  it('renders Shared UI primitives (Button, Card, Badge, FormField, Select, DataTable, Modal, StateFeedback)', () => {
    let closed = false;
    render(
      <div>
        <Card title="Thẻ mẫu" subtitle="Mô tả thẻ">
          <Badge tone="success">Hợp lệ</Badge>
          <FormField label="Chi nhánh" htmlFor="branch-select" hint="Chọn chi nhánh">
            <Select id="branch-select" defaultValue="CN01">
              <option value="CN01">Quận 1</option>
            </Select>
          </FormField>
          <FormField label="Mã" htmlFor="code-input">
            <TextInput id="code-input" placeholder="HV00001" />
          </FormField>
          <Button variant="primary">Xác nhận</Button>
          <DataTable
            columns={[{ key: 'id', header: 'Mã', render: (r: { id: string }) => r.id }]}
            rows={[{ id: 'HV00001' }]}
            rowKey={(r) => r.id}
          />
          <LoadingState message="Đang tải..." />
          <EmptyState title="Trống" />
          <ErrorState message="Lỗi kết nối" />
        </Card>
        <Modal
          open
          title="Hộp thoại"
          onClose={() => {
            closed = true;
          }}
        >
          Nội dung hộp thoại
        </Modal>
      </div>,
    );

    expect(screen.getByText('Thẻ mẫu')).toBeTruthy();
    expect(screen.getByText('Hợp lệ')).toBeTruthy();
    expect(screen.getByText('HV00001')).toBeTruthy();
    expect(screen.getByText('Nội dung hộp thoại')).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Đóng hộp thoại'));
    expect(closed).toBe(true);
  });
});
