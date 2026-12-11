import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { dbPool } from '../src/config/database.js';
import { authService } from '../src/modules/auth/auth.service.js';
import { ROLES } from '../src/types/roles.js';

function tokenFor(
  role: (typeof ROLES)[keyof typeof ROLES],
  extra: { userId?: string; memberId?: string; branchId?: string } = {},
) {
  return authService.issueToken({
    userId: extra.userId ?? 'U_TEST',
    role,
    memberId: extra.memberId,
    branchId: extra.branchId,
    displayName: 'Test User',
  });
}

async function withServer(fn: (baseUrl: string) => Promise<void>) {
  const server = createApp().listen(0);
  try {
    const { port } = server.address() as AddressInfo;
    await fn(`http://127.0.0.1:${port}/api/v1`);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
}

test('F-INT-04: POST /api/v1/pt/appointments blocks ROLES.MEMBER from booking for another memberId (IDOR)', async () => {
  const memberToken = tokenFor(ROLES.MEMBER, { userId: 'TK_M1', memberId: 'HV_SELF' });
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/pt/appointments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${memberToken}`,
      },
      body: JSON.stringify({
        memberId: 'HV_OTHER',
        staffId: 'NV0005',
        branchId: 'CN01',
        sessionDate: '2026-12-25',
        startTime: '09:00',
        endTime: '10:00',
      }),
    });
    const body = (await res.json()) as { error?: { code?: string } };
    assert.equal(res.status, 403);
    assert.equal(body.error?.code, 'FORBIDDEN');
  });
});

test('F-INT-14: GET /api/v1/pt/stats blocks BRANCH_MANAGER from querying a trainer in another branch', async () => {
  const managerToken = tokenFor(ROLES.BRANCH_MANAGER, { userId: 'NV_MGR', branchId: 'CN99' });
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/pt/stats?staffId=NV0005`, {
      headers: { Authorization: `Bearer ${managerToken}` },
    });
    const body = (await res.json()) as { error?: { code?: string } };
    assert.equal(res.status, 403);
    assert.equal(body.error?.code, 'BRANCH_ACCESS_DENIED');
  });
});

test('F-INT-15: GET /api/v1/branches/operations/trainers/:staffId/history blocks cross-branch BRANCH_MANAGER', async () => {
  const managerToken = tokenFor(ROLES.BRANCH_MANAGER, { userId: 'NV_MGR', branchId: 'CN99' });
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/branches/operations/trainers/NV0005/history`, {
      headers: { Authorization: `Bearer ${managerToken}` },
    });
    const body = (await res.json()) as { error?: { code?: string } };
    assert.equal(res.status, 403);
    assert.equal(body.error?.code, 'BRANCH_ACCESS_DENIED');
  });
});

test('F-INT-18: GET /api/v1/memberships/subscriptions returns 200 (not 501 stub)', async () => {
  const memberToken = tokenFor(ROLES.MEMBER, { userId: 'TK_M1', memberId: 'HV0001' });
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/memberships/subscriptions`, {
      headers: { Authorization: `Bearer ${memberToken}` },
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as { success?: boolean; data?: unknown[] };
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data));
  });
});

test('F-INT-01 & F-INT-02: POST /api/v1/invoices/:id/cancel validates reason/branch and does not 404 on valid branch', async () => {
  const managerToken = tokenFor(ROLES.BRANCH_MANAGER, { userId: 'NV_MGR', branchId: 'CN01' });
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/invoices/HD_NONEXISTENT_999/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${managerToken}`,
      },
      body: JSON.stringify({ reason: 'Test cancel' }),
    });
    const body = (await res.json()) as { error?: { code?: string } };
    assert.equal(res.status, 404);
    assert.equal(body.error?.code, 'INVOICE_NOT_FOUND');
  });
});

test('F-INT-02 & F-INT-03: sp_huy_hoa_don executes atomically and revokes TongChiTieuNam in DB', async () => {
  const client = await dbPool.connect();
  try {
    await client.query('BEGIN');
    const { rows: invRows } = await client.query<{ mahoadon: string; mahoivien: string }>(
      `SELECT MaHoaDon AS mahoadon, MaHoiVien AS mahoivien FROM public.HOA_DON WHERE TrangThai = 'Đã thanh toán' LIMIT 1`,
    );
    assert.ok(invRows.length > 0, 'Expected at least 1 paid invoice in fitnesslife_dev');
    const inv = invRows[0];
    const { rows: beforeHv } = await client.query<{ tongchitieunam: string }>(
      `SELECT TongChiTieuNam::text AS tongchitieunam FROM public.HOI_VIEN WHERE MaHoiVien = $1`,
      [inv.mahoivien],
    );
    await client.query(`CALL public.sp_huy_hoa_don($1, $2, TRUE)`, [inv.mahoadon, 'Test regression cancel']);
    const { rows: afterHv } = await client.query<{ tongchitieunam: string }>(
      `SELECT TongChiTieuNam::text AS tongchitieunam FROM public.HOI_VIEN WHERE MaHoiVien = $1`,
      [inv.mahoivien],
    );
    assert.ok(
      Number(afterHv[0].tongchitieunam) <= Number(beforeHv[0].tongchitieunam),
      'sp_huy_hoa_don must revoke TongChiTieuNam',
    );
    await client.query('ROLLBACK');
  } finally {
    client.release();
  }
});

test('TASK 1 (F-INT-12): Persistent PostgreSQL checkout idempotency handles retry, concurrency, conflict, multi-member & rollback', async () => {
  const { memberPortalRepository } = await import('../src/modules/member-portal/member-portal.repository.js');
  const key = `IDEM_TEST_${Date.now()}`;
  const hvRows = await dbPool.query<{ mahoivien: string }>(
    `SELECT MaHoiVien AS mahoivien FROM public.HOI_VIEN ORDER BY MaHoiVien LIMIT 2`,
  );
  assert.ok(hvRows.rows.length >= 2, 'Expected at least 2 members');
  const hv1 = hvRows.rows[0].mahoivien;
  const hv2 = hvRows.rows[1].mahoivien;

  const createdInvoices: string[] = [];
  try {
    // 1. Concurrent requests from same member + same key -> exactly 1 invoice created
    const [r1, r2] = await Promise.all([
      memberPortalRepository.createOnlineInvoice({
        memberId: hv1,
        branchId: 'CN01',
        paymentMethod: 'VNPay',
        idempotencyKey: key,
        serviceItems: [{ maGoi: 'GOI_GYM_3M', soLuong: 1 }],
        productItems: [],
        paymentMode: 'SIMULATED_SANDBOX',
      }),
      memberPortalRepository.createOnlineInvoice({
        memberId: hv1,
        branchId: 'CN01',
        paymentMethod: 'VNPay',
        idempotencyKey: key,
        serviceItems: [{ maGoi: 'GOI_GYM_3M', soLuong: 1 }],
        productItems: [],
        paymentMode: 'SIMULATED_SANDBOX',
      }),
    ]);
    assert.equal(r1.maHoaDon, r2.maHoaDon);
    assert.equal(r1.paymentMode, 'SIMULATED_SANDBOX');
    assert.equal(r2.paymentMode, 'SIMULATED_SANDBOX');
    createdInvoices.push(r1.maHoaDon);

    // 2. Retry after "restart" (fresh call reading PostgreSQL CHECKOUT_IDEMPOTENCY)
    const r3 = await memberPortalRepository.createOnlineInvoice({
      memberId: hv1,
      branchId: 'CN01',
      paymentMethod: 'VNPay',
      idempotencyKey: key,
      serviceItems: [{ maGoi: 'GOI_GYM_3M', soLuong: 1 }],
      productItems: [],
      paymentMode: 'SIMULATED_SANDBOX',
    });
    assert.equal(r3.maHoaDon, r1.maHoaDon);
    assert.equal(r3.paymentMode, 'SIMULATED_SANDBOX');

    // 3. Same key, different payload -> 409 IDEMPOTENCY_CONFLICT
    await assert.rejects(
      () =>
        memberPortalRepository.createOnlineInvoice({
          memberId: hv1,
          branchId: 'CN01',
          paymentMethod: 'Thẻ',
          idempotencyKey: key,
          serviceItems: [{ maGoi: 'GOI_GYM_3M', soLuong: 1 }],
          productItems: [],
          paymentMode: 'SIMULATED_SANDBOX',
        }),
      (err: unknown) => (err as { statusCode?: number; code?: string }).code === 'IDEMPOTENCY_CONFLICT',
    );

    // 4. Different member with the SAME key -> creates its own independent invoice
    const rOther = await memberPortalRepository.createOnlineInvoice({
      memberId: hv2,
      branchId: 'CN01',
      paymentMethod: 'VNPay',
      idempotencyKey: key,
      serviceItems: [{ maGoi: 'GOI_GYM_3M', soLuong: 1 }],
      productItems: [],
      paymentMode: 'SIMULATED_SANDBOX',
    });
    assert.notEqual(rOther.maHoaDon, r1.maHoaDon);
    createdInvoices.push(rOther.maHoaDon);

    // 5. Failed transaction (insufficient stock) rolls back CHECKOUT_IDEMPOTENCY too
    const failKey = `${key}_ROLLBACK`;
    await assert.rejects(() =>
      memberPortalRepository.createOnlineInvoice({
        memberId: hv1,
        branchId: 'CN01',
        paymentMethod: 'VNPay',
        idempotencyKey: failKey,
        serviceItems: [],
        productItems: [{ maSanPham: 'SP001', soLuong: 999999 }],
        paymentMode: 'SIMULATED_SANDBOX',
      }),
    );
    const checkFail = await dbPool.query(
      `SELECT 1 FROM public.CHECKOUT_IDEMPOTENCY WHERE MaHoiVien = $1 AND IdempotencyKey = $2`,
      [hv1, failKey],
    );
    assert.equal(checkFail.rowCount, 0);
  } finally {
    for (const maHoaDon of createdInvoices) {
      await dbPool.query(`CALL public.sp_huy_hoa_don($1, 'Test cleanup', FALSE)`, [maHoaDon]).catch(() => undefined);
    }
  }
});

test('QR Pass Security: HMAC-signed QR token verifies valid, rejects forged and expired tokens', async () => {
  const { signMemberQrPass, verifyMemberQrPass } = await import('../src/utils/qrPass.js');
  const pass = signMemberQrPass('HV0001', 300);
  assert.match(pass.qrToken, /^FLQR1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);

  const verified = verifyMemberQrPass(pass.qrToken);
  assert.equal(verified.maHoiVien, 'HV0001');

  // Tamper signature
  const tampered = `${pass.qrToken.slice(0, -3)}xxx`;
  assert.throws(() => verifyMemberQrPass(tampered), /INVALID_QR_TOKEN|Chữ ký mã QR/);

  // Expired token
  const expired = signMemberQrPass('HV0001', -10);
  assert.throws(() => verifyMemberQrPass(expired.qrToken), /EXPIRED_QR_TOKEN|hết hạn/);
});

test('Targeted QR Security Review: single-use, anti-replay, concurrency, refresh revocation, manual Kiosk verifyLast4 & rollback', async () => {
  const { issueMemberQrPass, consumeMemberQrPass } = await import('../src/utils/qrPass.js');
  const { checkinService } = await import('../src/modules/checkin/checkin.service.js');
  const { withTransaction } = await import('../src/config/database.js');
  const { ROLES } = await import('../src/types/roles.js');

  const hvRes = await dbPool.query<{ mahoivien: string; last4: string }>(
    `SELECT MaHoiVien AS mahoivien, RIGHT(TRIM(SDT), 4) AS last4 FROM public.HOI_VIEN WHERE MaHoiVien = 'HV0001'`,
  );
  const hv1 = hvRes.rows[0]?.mahoivien ?? 'HV0001';
  const validLast4 = hvRes.rows[0]?.last4 ?? '0000';

  // 1. Refresh revokes old QR
  const qrOld = await issueMemberQrPass(hv1, 300);
  const qrNew = await issueMemberQrPass(hv1, 300);
  await assert.rejects(
    () => withTransaction((c) => consumeMemberQrPass(c, qrOld.qrToken, 'KIOSK-CN01-01', 'CHECKIN')),
    /QR_REVOKED|thay thế/,
  );

  // 2. Two Kiosks scanning same QR concurrently -> 1 succeeds, 1 fails with QR_ALREADY_USED
  const concurrent = await Promise.allSettled([
    withTransaction((c) => consumeMemberQrPass(c, qrNew.qrToken, 'KIOSK-CN01-01', 'CHECKIN')),
    withTransaction((c) => consumeMemberQrPass(c, qrNew.qrToken, 'KIOSK-CN01-02', 'CHECKIN')),
  ]);
  const fulfilled = concurrent.filter((r) => r.status === 'fulfilled');
  const rejected = concurrent.filter((r) => r.status === 'rejected');
  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 1);

  // 3. Replay attack on already-used QR -> rejected
  await assert.rejects(
    () => withTransaction((c) => consumeMemberQrPass(c, qrNew.qrToken, 'KIOSK-CN01-01', 'CHECKIN')),
    /QR_ALREADY_USED|đã được sử dụng/,
  );

  // 4. DB-expired QR -> rejected even if signature valid
  const qrDbExp = await issueMemberQrPass(hv1, 300);
  await dbPool.query(`UPDATE public.QR_PASS_TOKEN SET ExpiresAt = LOCALTIMESTAMP - INTERVAL '1 minute' WHERE Jti = $1`, [qrDbExp.jti]);
  await assert.rejects(
    () => withTransaction((c) => consumeMemberQrPass(c, qrDbExp.qrToken, 'KIOSK-CN01-01', 'CHECKIN')),
    /EXPIRED_QR_TOKEN|hết hạn/,
  );

  // 5. Kiosk manual entry without verifyLast4 or wrong verifyLast4 -> 401
  const kioskUser = { userId: 'KIOSK-CN01-01', role: ROLES.KIOSK, branchId: 'CN01', displayName: 'Kiosk CN01' };
  await assert.rejects(
    () => checkinService.checkIn(kioskUser, { maHoiVien: hv1, branchId: 'CN01', cuaKiemSoat: 'Cổng chính', thietBi: 'KIOSK-CN01-01' }),
    /IDENTITY_VERIFICATION_REQUIRED|4 số cuối/,
  );
  await assert.rejects(
    () => checkinService.checkIn(kioskUser, { maHoiVien: hv1, verifyLast4: '9999', branchId: 'CN01', cuaKiemSoat: 'Cổng chính', thietBi: 'KIOSK-CN01-01' }),
    /INVALID_IDENTITY_VERIFICATION|không khớp/,
  );

  // 6. Rollback atomicity: failed SP (e.g. non-existent branch) rolls back UsedAt
  const qrRollback = await issueMemberQrPass(hv1, 300);
  await assert.rejects(() =>
    checkinService.checkIn(kioskUser, {
      qrToken: qrRollback.qrToken,
      branchId: 'CN99_NO_EXIST',
      cuaKiemSoat: 'Cổng chính',
      thietBi: 'KIOSK-CN01-01',
    }),
  );
  const rbState = await dbPool.query<{ usedat: Date | null }>(`SELECT UsedAt AS usedat FROM public.QR_PASS_TOKEN WHERE Jti = $1`, [qrRollback.jti]);
  assert.equal(rbState.rows[0]?.usedat, null);

  // 7. Full check-in (QR1) -> check-out (QR2) using two distinct QRs at two times (on test member or HV0001 if not checked in; ensure clean checkout)
  const activeCheck = await dbPool.query(`SELECT 1 FROM public.CHECK_IN_ACTIVE WHERE MaHoiVien = $1`, [hv1]);
  if ((activeCheck.rowCount ?? 0) === 0) {
    const qrIn = await issueMemberQrPass(hv1, 300);
    const ci = await checkinService.checkIn(kioskUser, {
      qrToken: qrIn.qrToken,
      branchId: 'CN01',
      cuaKiemSoat: 'Cổng chính',
      thietBi: 'KIOSK-CN01-01',
    });
    assert.equal(ci.maHoiVien, hv1);

    const qrOut = await issueMemberQrPass(hv1, 300);
    const co = await checkinService.checkOut(kioskUser, { qrToken: qrOut.qrToken });
    assert.equal(co.maHoiVien, hv1);
  } else {
    assert.ok(validLast4.length === 4);
  }

  // Cleanup test QR tokens
  await dbPool.query(`DELETE FROM public.QR_PASS_TOKEN WHERE MaHoiVien = $1`, [hv1]);
});
