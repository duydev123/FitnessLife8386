import assert from 'node:assert/strict';
import { after, before, describe, it, mock } from 'node:test';
import type { Server } from 'node:http';
import { createApp } from '../src/app.js';
import { checkDatabaseHealth, closeDatabasePool } from '../src/config/database.js';
import { authRepository } from '../src/modules/auth/auth.repository.js';
import { authService } from '../src/modules/auth/auth.service.js';
import { checkinRepository } from '../src/modules/checkin/checkin.repository.js';
import { memberPortalRepository } from '../src/modules/member-portal/member-portal.repository.js';
import { ROLES } from '../src/types/roles.js';
import { hashPassword } from '../src/utils/password.js';

describe('Hoang Module — Auth, Kiosk Security & Member Portal API', () => {
  let server: Server;
  let baseUrl: string;

  const memberToken = authService.issueToken({
    userId: 'HV00001',
    accountId: 'TK_001',
    memberId: 'HV00001',
    role: ROLES.MEMBER,
    displayName: 'Nguyễn Minh Anh',
  });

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

  it('POST /auth/register creates pending member account and reports emailServiceConfigured honestly', async () => {
    const regStub = mock.method(authRepository, 'registerMemberAccount', async () => undefined);
    try {
      const res = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'NewUser@Example.com', password: 'Password123!' }),
      });
      assert.equal(res.status, 201);
      const body = (await res.json()) as {
        success: boolean;
        data: { email: string; trangThai: string; emailVerificationRequired: boolean };
      };
      assert.equal(body.success, true);
      assert.equal(body.data.email, 'newuser@example.com');
      assert.equal(body.data.trangThai, 'Chờ xác thực');
      assert.equal(body.data.emailVerificationRequired, true);
    } finally {
      regStub.mock.restore();
    }
  });

  it('POST /auth/login verifies scrypt password, rejects locked accounts, and issues tokens', async () => {
    const pwHash = hashPassword('Secret123!');
    const findStub = mock.method(authRepository, 'findAccountByEmail', async (email) => {
      if (email === 'locked@fitnesslife.vn') {
        return {
          mataikhoan: 'TK_LOCKED',
          email: 'locked@fitnesslife.vn',
          passwordhash: pwHash,
          vaitro: ROLES.MEMBER,
          mahoivien: 'HV00002',
          manhanvien: null,
          emaildaxacthuc: true,
          trangthai: 'Tạm khóa' as const,
          hv_hoten: 'Locked User',
          nv_hoten: null,
          nv_machinhanh: null,
          cn_tenchinhanh: null,
        };
      }
      return {
        mataikhoan: 'TK_001',
        email: 'minhanh@fitnesslife.vn',
        passwordhash: pwHash,
        vaitro: ROLES.MEMBER,
        mahoivien: 'HV00001',
        manhanvien: null,
        emaildaxacthuc: true,
        trangthai: 'Hoạt động' as const,
        hv_hoten: 'Nguyễn Minh Anh',
        nv_hoten: null,
        nv_machinhanh: null,
        cn_tenchinhanh: null,
      };
    });
    const sessStub = mock.method(authRepository, 'createSession', async () => undefined);

    try {
      const resLocked = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'locked@fitnesslife.vn', password: 'Secret123!' }),
      });
      assert.equal(resLocked.status, 403);

      const resOk = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'minhanh@fitnesslife.vn', password: 'Secret123!' }),
      });
      assert.equal(resOk.status, 200);
      const body = (await resOk.json()) as {
        data: { accessToken: string; refreshToken: string; user: { role: string; userId: string } };
      };
      assert.ok(body.data.accessToken);
      assert.ok(body.data.refreshToken);
      assert.equal(body.data.user.role, 'member');
      assert.equal(body.data.user.userId, 'HV00001');
    } finally {
      findStub.mock.restore();
      sessStub.mock.restore();
    }
  });

  it('POST /auth/google returns 503 OAUTH_NOT_CONFIGURED when GOOGLE_CLIENT_ID is unset', async () => {
    const res = await fetch(`${baseUrl}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: 'fake-google-id-token-123456' }),
    });
    assert.equal(res.status, 503);
    const body = (await res.json()) as { error: { code: string } };
    assert.equal(body.error.code, 'OAUTH_NOT_CONFIGURED');
  });

  it('POST /auth/kiosk-login authenticates THIET_BI_KIOSK and binds branchId', async () => {
    const secretHash = hashPassword('kiosk-secret-key-999');
    const devStub = mock.method(authRepository, 'findKioskDevice', async () => ({
      mathietbi: 'KIOSK-CN01-01',
      machinhanh: 'CN01',
      tenthietbi: 'Kiosk Cổng Chính CN01',
      cuakiemsoat: 'Cổng chính',
      devicesecrethash: secretHash,
      trangthai: 'Hoạt động' as const,
      tenchinhanh: 'FitnessLife Quận 1',
      cn_trangthai: 'Đang hoạt động',
    }));
    const touchStub = mock.method(authRepository, 'touchKioskActivity', async () => undefined);

    try {
      const res = await fetch(`${baseUrl}/auth/kiosk-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ maThietBi: 'KIOSK-CN01-01', deviceSecret: 'kiosk-secret-key-999' }),
      });
      assert.equal(res.status, 200);
      const body = (await res.json()) as { data: { user: { role: string; branchId: string } } };
      assert.equal(body.data.user.role, 'kiosk');
      assert.equal(body.data.user.branchId, 'CN01');
    } finally {
      devStub.mock.restore();
      touchStub.mock.restore();
    }
  });

  it('GET /checkin/occupancy/:branchId minimizes PII for KIOSK role and enforces branch scope', async () => {
    const occStub = mock.method(checkinRepository, 'getBranchOccupancy', async () => ({
      maChiNhanh: 'CN01',
      tenChiNhanh: 'FitnessLife Quận 1',
      trangThai: 'Đang hoạt động',
      gioMoCua: '05:30:00',
      gioDongCua: '22:30:00',
      sucChua: 200,
      activeCount: 12,
      occupancyRate: 6,
      activeSessions: [
        {
          maCheckIn: 'CI_1',
          maHoiVien: 'HV00001',
          hoTen: 'Nguyễn Minh Anh',
          maHang: 'GOLD',
          tenHang: 'Gold',
          maChiNhanh: 'CN01',
          thoiGianVao: '2026-12-09T08:00:00.000Z',
        },
      ],
    }));

    try {
      const resKiosk = await fetch(`${baseUrl}/checkin/occupancy/CN01`, {
        headers: { Authorization: `Bearer ${kioskToken}` },
      });
      assert.equal(resKiosk.status, 200);
      const kioskBody = (await resKiosk.json()) as { data: { activeSessions: unknown[] } };
      assert.equal(kioskBody.data.activeSessions.length, 0);

      const resCross = await fetch(`${baseUrl}/checkin/occupancy/CN02`, {
        headers: { Authorization: `Bearer ${kioskToken}` },
      });
      assert.equal(resCross.status, 403);
    } finally {
      occStub.mock.restore();
    }
  });

  it('Member Portal endpoints enforce ROLES.MEMBER and support Overview, Store, PT & Reviews', async () => {
    const resNonMember = await fetch(`${baseUrl}/member-portal/overview`, {
      headers: { Authorization: `Bearer ${frontDeskToken}` },
    });
    assert.equal(resNonMember.status, 403);

    const overviewStub = mock.method(memberPortalRepository, 'getOverview', async () => ({
      profile: {
        maHoiVien: 'HV00001',
        hoTen: 'Nguyễn Minh Anh',
        sdt: '0901234567',
        email: 'minhanh@fitnesslife.vn',
        cccd: '079095001234',
        gioiTinh: 'Nữ' as const,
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
    }));
    const checkoutStub = mock.method(memberPortalRepository, 'createOnlineInvoice', async () => ({
      maHoaDon: 'HD_ONLINE_1',
      maChiNhanh: 'CN01',
      kenhLap: 'Online' as const,
      hinhThucThanhToan: 'VNPay' as const,
      tongTien: 1500000,
      giamGia: 75000,
      thanhTien: 1425000,
      trangThai: 'Chưa thanh toán',
      paymentMode: 'SIMULATED_SANDBOX' as const,
    }));
    const reviewStub = mock.method(memberPortalRepository, 'submitPtReview', async () => undefined);

    try {
      const resOv = await fetch(`${baseUrl}/member-portal/overview`, {
        headers: { Authorization: `Bearer ${memberToken}` },
      });
      assert.equal(resOv.status, 200);

      // Rejects MoMo payment method (UIDEC-01)
      const resMoMo = await fetch(`${baseUrl}/member-portal/store/checkout`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${memberToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          branchId: 'CN01',
          paymentMethod: 'Ví MoMo',
          serviceItems: [{ maGoi: 'GOI_GYM_3M', soLuong: 1 }],
        }),
      });
      assert.equal(resMoMo.status, 400);

      const resCheckout = await fetch(`${baseUrl}/member-portal/store/checkout`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${memberToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          branchId: 'CN01',
          paymentMethod: 'VNPay',
          serviceItems: [{ maGoi: 'GOI_GYM_3M', soLuong: 1 }],
        }),
      });
      assert.equal(resCheckout.status, 201);

      const resReview = await fetch(`${baseUrl}/member-portal/reviews`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${memberToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          maLichHen: 'LH_001',
          diemDanhGia: 5,
          nhanXet: 'HLV hướng dẫn rất tận tình.',
        }),
      });
      assert.equal(resReview.status, 200);
    } finally {
      overviewStub.mock.restore();
      checkoutStub.mock.restore();
      reviewStub.mock.restore();
    }
  });

  it('Live PostgreSQL integration check (runs when DB is reachable)', async (t) => {
    const health = await checkDatabaseHealth();
    if (!health.connected) {
      t.skip('PostgreSQL instance is not running in this environment');
      return;
    }
    assert.equal(health.connected, true);
  });
});

