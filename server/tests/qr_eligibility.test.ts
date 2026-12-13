import assert from 'node:assert/strict';
import { after, before, describe, it, mock } from 'node:test';
import type { Server } from 'node:http';
import { createApp } from '../src/app.js';
import { closeDatabasePool, dbPool } from '../src/config/database.js';
import { authService } from '../src/modules/auth/auth.service.js';
import { memberPortalRepository } from '../src/modules/member-portal/member-portal.repository.js';
import { ROLES } from '../src/types/roles.js';
import { consumeMemberQrPass, issueMemberQrPass, signMemberQrPass } from '../src/utils/qrPass.js';

describe('QR Eligibility — API & Business Rules', () => {
  let server: Server;
  let baseUrl: string;

  const memberToken = authService.issueToken({
    userId: 'HV_QR_TEST',
    accountId: 'TK_QR_TEST',
    memberId: 'HV_QR_TEST',
    role: ROLES.MEMBER,
    displayName: 'QR Test Member',
  });

  const baseOverview = {
    profile: {
      maHoiVien: 'HV_QR_TEST',
      hoTen: 'QR Test Member',
      sdt: '0900000099',
      email: 'qrtest@example.com',
      cccd: '079000000099',
      gioiTinh: 'Nam' as const,
      ngaySinh: '1998-01-01',
      ngayDangKy: '2026-01-01',
      tongChiTieuNam: 0,
      diemTichLuy: 0,
      maHang: 'SILVER',
      tenHang: 'Silver',
      tyLeChietKhau: 0.05,
      nextTier: null,
    },
    activePackages: [],
    activePackagesTotal: 0,
    upcomingAppointments: [],
    recentCheckins: [],
  };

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
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await closeDatabasePool();
  });

  it('rejects direct API GET /member-portal/qr-pass with 403 when member has no eligible package', async () => {
    mock.method(memberPortalRepository, 'getOverview', async () => ({
      ...baseOverview,
      qrEligibility: { eligible: false, mode: 'NONE' as const },
    }));

    const res = await fetch(`${baseUrl}/member-portal/qr-pass`, {
      headers: { Authorization: `Bearer ${memberToken}` },
    });
    const body = (await res.json()) as { success: boolean; error?: { code: string } };
    assert.equal(res.status, 403);
    assert.equal(body.success, false);
    assert.equal(body.error?.code, 'NO_ELIGIBLE_MEMBERSHIP');
    mock.restoreAll();
  });

  it('issues CHECKIN QR pass when member has eligible package', async () => {
    mock.method(memberPortalRepository, 'getOverview', async () => ({
      ...baseOverview,
      qrEligibility: { eligible: true, mode: 'CHECKIN' as const },
    }));
    mock.method(dbPool, 'connect', async () => ({
      query: async () => ({ rowCount: 1, rows: [] }),
      release: () => {},
    }) as never);

    const res = await fetch(`${baseUrl}/member-portal/qr-pass`, {
      headers: { Authorization: `Bearer ${memberToken}` },
    });
    const body = (await res.json()) as {
      success: boolean;
      data?: { qrToken: string; ttlSeconds: number; action: string };
    };
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data?.ttlSeconds, 300);
    assert.equal(body.data?.action, 'CHECKIN');
    assert.ok(body.data?.qrToken.startsWith('FLQR1.'));
    mock.restoreAll();
  });

  it('issues CHECKOUT QR pass when member has open session even with expired package', async () => {
    mock.method(memberPortalRepository, 'getOverview', async () => ({
      ...baseOverview,
      qrEligibility: { eligible: true, mode: 'CHECKOUT' as const },
    }));
    mock.method(dbPool, 'connect', async () => ({
      query: async () => ({ rowCount: 1, rows: [] }),
      release: () => {},
    }) as never);

    const res = await fetch(`${baseUrl}/member-portal/qr-pass`, {
      headers: { Authorization: `Bearer ${memberToken}` },
    });
    const body = (await res.json()) as {
      success: boolean;
      data?: { qrToken: string; action: string };
    };
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data?.action, 'CHECKOUT');
    mock.restoreAll();
  });

  it('verifies eligibility query and anti-replay QR token lifecycle against live PostgreSQL', async () => {
    // 1. Live DB check for a non-existent member (no package, no open session)
    const emptyElig = await memberPortalRepository.getQrEligibility('HV_NON_EXISTENT');
    assert.equal(emptyElig.hasEligibleMembership, false);
    assert.equal(emptyElig.hasOpenSession, false);

    // 2. Live DB check for an existing active member (e.g. HV0001 from seed_auth)
    const realElig = await memberPortalRepository.getQrEligibility('HV0001');
    assert.equal(typeof realElig.hasEligibleMembership, 'boolean');
    assert.equal(typeof realElig.hasOpenSession, 'boolean');

    // 3. Anti-replay: expired, revoked, and already-used QR tokens
    const client = await dbPool.connect();
    try {
      await client.query('BEGIN');
      const sampleHv = (await client.query(`SELECT MaHoiVien FROM public.HOI_VIEN LIMIT 1`)).rows[0]?.mahoivien;
      if (sampleHv) {
        const expired = signMemberQrPass(sampleHv, -10);
        await assert.rejects(() => consumeMemberQrPass(client, expired.qrToken, 'KIOSK-01', 'CHECKIN'), /hết hạn/);

        const pass1 = await issueMemberQrPass(sampleHv, 300);
        const pass2 = await issueMemberQrPass(sampleHv, 300);
        await assert.rejects(() => consumeMemberQrPass(client, pass1.qrToken, 'KIOSK-01', 'CHECKIN'), /bị thay thế/);

        const consumed = await consumeMemberQrPass(client, pass2.qrToken, 'KIOSK-01', 'CHECKIN');
        assert.equal(consumed.maHoiVien, sampleHv);
        await assert.rejects(() => consumeMemberQrPass(client, pass2.qrToken, 'KIOSK-01', 'CHECKIN'), /đã được sử dụng/);
      }
      await client.query('ROLLBACK');
    } finally {
      client.release();
    }
  });
});
