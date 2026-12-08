import assert from 'node:assert/strict';
import { after, before, describe, it, mock } from 'node:test';
import type { Server } from 'node:http';
import { createApp } from '../src/app.js';
import { checkDatabaseHealth, closeDatabasePool, dbPool } from '../src/config/database.js';
import { authService } from '../src/modules/auth/auth.service.js';
import { branchesRepository } from '../src/modules/branches/branches.repository.js';
import { checkinRepository } from '../src/modules/checkin/checkin.repository.js';
import { reportsRepository } from '../src/modules/reports/reports.repository.js';
import { ROLES } from '../src/types/roles.js';

describe('Hoang Module — Check-in, Branches & Reports API', () => {
  let server: Server;
  let baseUrl: string;

  const kioskToken = authService.issueToken({
    userId: 'KIOSK-01',
    role: ROLES.KIOSK,
    branchId: 'CN01',
    displayName: 'Kiosk Quận 1',
  });

  const frontDeskToken = authService.issueToken({
    userId: 'NV_LT_01',
    role: ROLES.FRONT_DESK,
    branchId: 'CN01',
    displayName: 'Lễ tân CN01',
  });

  const branchManagerToken = authService.issueToken({
    userId: 'NV_BM_01',
    role: ROLES.BRANCH_MANAGER,
    branchId: 'CN01',
    displayName: 'Quản lý CN01',
  });

  const hqToken = authService.issueToken({
    userId: 'NV_HQ_01',
    role: ROLES.HEADQUARTERS,
    displayName: 'Giám đốc vận hành HQ',
  });

  const memberToken = authService.issueToken({
    userId: 'HV00001',
    role: ROLES.MEMBER,
    displayName: 'Nguyễn Văn A',
  });

  before(async () => {
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    mock.restoreAll();
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    await closeDatabasePool();
  });

  it('POST /checkin calls sp_checkin and returns 201 with member & occupancy snapshot', async () => {
    const spStub = mock.method(checkinRepository, 'callSpCheckin', async () => ({
      p_success: true,
      p_macheckin: 'CI_90001',
      p_code: 'CHECKIN_OK',
      p_message: 'Check-in thành công',
    }));
    const memberStub = mock.method(checkinRepository, 'getMemberSnapshot', async () => ({
      maHoiVien: 'HV00001',
      hoTen: 'Nguyễn Văn A',
      maHang: 'GOLD',
      tenHang: 'Gold',
    }));
    const occStub = mock.method(checkinRepository, 'getBranchOccupancy', async () => ({
      maChiNhanh: 'CN01',
      tenChiNhanh: 'FitnessLife Quận 1',
      trangThai: 'Đang hoạt động',
      gioMoCua: '05:30:00',
      gioDongCua: '22:30:00',
      sucChua: 200,
      activeCount: 42,
      occupancyRate: 21,
      activeSessions: [],
    }));

    try {
      const res = await fetch(`${baseUrl}/checkin`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${kioskToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          maHoiVien: 'HV00001',
          cuaKiemSoat: 'Cổng chính',
          thietBi: 'Kiosk-01',
        }),
      });
      assert.equal(res.status, 201);
      const body = (await res.json()) as {
        success: boolean;
        data: { maCheckIn: string; code: string; member: { hoTen: string }; occupancy: { activeCount: number } };
      };
      assert.equal(body.success, true);
      assert.equal(body.data.maCheckIn, 'CI_90001');
      assert.equal(body.data.code, 'CHECKIN_OK');
      assert.equal(body.data.member.hoTen, 'Nguyễn Văn A');
      assert.equal(body.data.occupancy.activeCount, 42);
      assert.equal(spStub.mock.callCount(), 1);
    } finally {
      spStub.mock.restore();
      memberStub.mock.restore();
      occStub.mock.restore();
    }
  });

  it('POST /checkin maps sp_checkin business rejections (ALREADY_CHECKED_IN, NO_ELIGIBLE_MEMBERSHIP) to 409/422', async () => {
    const spStub = mock.method(checkinRepository, 'callSpCheckin', async () => ({
      p_success: false,
      p_macheckin: null,
      p_code: 'ALREADY_CHECKED_IN',
      p_message: 'Hội viên HV00001 đang có phiên check-in chưa check-out',
    }));

    try {
      const res = await fetch(`${baseUrl}/checkin`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${frontDeskToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ maHoiVien: 'HV00001' }),
      });
      assert.equal(res.status, 409);
      const body = (await res.json()) as { success: boolean; error: { code: string } };
      assert.equal(body.success, false);
      assert.equal(body.error.code, 'ALREADY_CHECKED_IN');
    } finally {
      spStub.mock.restore();
    }
  });

  it('POST /checkin enforces branch scope and rejects cross-branch requests with 403', async () => {
    const res = await fetch(`${baseUrl}/checkin`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kioskToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ maHoiVien: 'HV00001', branchId: 'CN02' }),
    });
    assert.equal(res.status, 403);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'BRANCH_ACCESS_DENIED');
  });

  it('POST /checkin/checkout calls sp_checkout and handles NO_ACTIVE_SESSION as 404', async () => {
    const spStub = mock.method(checkinRepository, 'callSpCheckout', async () => ({
      p_success: false,
      p_macheckin: null,
      p_code: 'NO_ACTIVE_SESSION',
      p_message: 'Hội viên HV00001 không có phiên check-in đang mở',
    }));

    try {
      const res = await fetch(`${baseUrl}/checkin/checkout`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${kioskToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ maHoiVien: 'HV00001' }),
      });
      assert.equal(res.status, 404);
      const body = (await res.json()) as { error: { code: string } };
      assert.equal(body.error.code, 'NO_ACTIVE_SESSION');
    } finally {
      spStub.mock.restore();
    }
  });

  it('GET /checkin/history returns paginated history scoped to user branch', async () => {
    let receivedBranchId: string | undefined;
    const histStub = mock.method(checkinRepository, 'getHistory', async (filter) => {
      receivedBranchId = filter.branchId;
      return {
        total: 1,
        items: [
          {
            maCheckIn: 'CI_1',
            maHoiVien: 'HV00001',
            hoTen: 'Nguyễn Văn A',
            maHang: 'GOLD',
            maChiNhanh: 'CN01',
            tenChiNhanh: 'FitnessLife Quận 1',
            thoiGianVao: '2026-04-01T08:00:00.000Z',
            thoiGianRa: null,
            cuaKiemSoat: 'Cổng chính',
            thietBi: 'Kiosk-01',
          },
        ],
      };
    });

    try {
      const res = await fetch(`${baseUrl}/checkin/history?page=1&limit=10`, {
        headers: { Authorization: `Bearer ${frontDeskToken}` },
      });
      assert.equal(res.status, 200);
      assert.equal(receivedBranchId, 'CN01');
      const body = (await res.json()) as { success: boolean; data: unknown[]; meta: { total: number } };
      assert.equal(body.success, true);
      assert.equal(body.data.length, 1);
      assert.equal(body.meta.total, 1);
    } finally {
      histStub.mock.restore();
    }
  });

  it('GET /branches restricts branch-scoped user to assigned branch and allows HQ full list', async () => {
    let seenFilterBranch: string | undefined;
    const branchStub = mock.method(branchesRepository, 'findAll', async (filter) => {
      seenFilterBranch = filter.branchId;
      return [
        {
          maChiNhanh: 'CN01',
          tenChiNhanh: 'FitnessLife Quận 1',
          trangThai: 'Đang hoạt động' as const,
          diaChi: '123 Lê Lợi',
          soDienThoai: '0901234567',
          gioMoCua: '05:30:00',
          gioDongCua: '22:30:00',
          sucChua: 200,
          activeCheckins: 15,
          occupancyRate: 7.5,
        },
      ];
    });

    try {
      const resBm = await fetch(`${baseUrl}/branches`, {
        headers: { Authorization: `Bearer ${branchManagerToken}` },
      });
      assert.equal(resBm.status, 200);
      assert.equal(seenFilterBranch, 'CN01');

      const resHq = await fetch(`${baseUrl}/branches`, {
        headers: { Authorization: `Bearer ${hqToken}` },
      });
      assert.equal(resHq.status, 200);
      assert.equal(seenFilterBranch, undefined);
    } finally {
      branchStub.mock.restore();
    }
  });

  it('Reports endpoints enforce RBAC and branch scope', async () => {
    const resMember = await fetch(`${baseUrl}/reports/checkins/monthly`, {
      headers: { Authorization: `Bearer ${memberToken}` },
    });
    assert.equal(resMember.status, 403);

    const resBmHq = await fetch(`${baseUrl}/reports/hq/overview`, {
      headers: { Authorization: `Bearer ${branchManagerToken}` },
    });
    assert.equal(resBmHq.status, 403);

    const resCrossBranch = await fetch(`${baseUrl}/reports/branches/CN02/overview`, {
      headers: { Authorization: `Bearer ${branchManagerToken}` },
    });
    assert.equal(resCrossBranch.status, 403);
  });

  it('GET /checkin/occupancy/:branchId enforces RBAC (blocks MEMBER) and route-level branch scope', async () => {
    const resMember = await fetch(`${baseUrl}/checkin/occupancy/CN01`, {
      headers: { Authorization: `Bearer ${memberToken}` },
    });
    assert.equal(resMember.status, 403);

    const resCrossBranch = await fetch(`${baseUrl}/checkin/occupancy/CN02`, {
      headers: { Authorization: `Bearer ${kioskToken}` },
    });
    assert.equal(resCrossBranch.status, 403);
    const body = (await resCrossBranch.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'BRANCH_ACCESS_DENIED');
  });

  it('POST /reports/refresh handles PostgreSQL 42501 insufficient_privilege cleanly as 403', async () => {
    const refreshStub = mock.method(reportsRepository, 'refreshMaterializedViews', async () => {
      const err = new Error('must be owner of materialized view') as Error & { code?: string };
      err.code = '42501';
      throw err;
    });

    try {
      const res = await fetch(`${baseUrl}/reports/refresh`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${hqToken}` },
      });
      assert.equal(res.status, 403);
      const body = (await res.json()) as { error: { code: string } };
      assert.equal(body.error.code, 'MV_REFRESH_FORBIDDEN');
    } finally {
      refreshStub.mock.restore();
    }
  });

  it('Live PostgreSQL integration & EXPLAIN check (runs when DB is reachable)', async (t) => {
    const health = await checkDatabaseHealth();
    if (!health.connected) {
      t.skip('PostgreSQL instance is not running in this environment');
      return;
    }

    const mvExplain = await dbPool.query<{ 'QUERY PLAN': string }>(
      `EXPLAIN (ANALYZE, BUFFERS)
       SELECT Thang, MaChiNhanh, TenChiNhanh, SoLuotCheckIn, SoHoiVienDuyNhat
       FROM public.mv_thong_ke_checkin_thang
       WHERE MaChiNhanh = 'CN01'
       ORDER BY Thang DESC`,
    );
    assert.ok(mvExplain.rows.length > 0);
  });
});

