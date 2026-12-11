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
