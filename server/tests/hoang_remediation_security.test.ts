import { createHmac } from 'node:crypto';
import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { clearAuthRateLimitBuckets } from '../src/middleware/authRateLimit.middleware.js';
import { errorHandler } from '../src/middleware/error.middleware.js';
import { memberPortalRepository } from '../src/modules/member-portal/member-portal.repository.js';

const app = createApp();
let server: http.Server;
let baseUrl = '';
const origProcessWebhook = memberPortalRepository.processExternalWebhook;
const origSecret = env.VNPAY_WEBHOOK_SECRET;

before(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

after(async () => {
  memberPortalRepository.processExternalWebhook = origProcessWebhook;
  env.VNPAY_WEBHOOK_SECRET = origSecret;
  clearAuthRateLimitBuckets();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

async function postJson(path: string, body: Record<string, unknown>) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  return { status: res.status, headers: res.headers, body: json };
}

test('F-REV-01: external webhook rejects missing, invalid, or tampered HMAC signatures', async () => {
  env.VNPAY_WEBHOOK_SECRET = 'test-webhook-secret-123456';
  let dbCalled = false;
  memberPortalRepository.processExternalWebhook = async (params) => {
    dbCalled = true;
    return { maHoaDon: params.maHoaDon, trangThai: 'Đã thanh toán', idempotent: false };
  };

  const missingRes = await postJson('/api/v1/member-portal/store/webhook', {
    maHoaDon: 'HD_TEST_01',
    status: 'PAID',
    amount: 500000,
    paymentMethod: 'VNPay',
    transactionRef: 'TXN-HD_TEST_01',
  });
  assert.equal(missingRes.status, 401);
  assert.equal((missingRes.body?.error as { code?: string })?.code, 'MISSING_PAYMENT_SIGNATURE');
  assert.equal(dbCalled, false);

  const invalidRes = await postJson('/api/v1/member-portal/store/webhook', {
    maHoaDon: 'HD_TEST_01',
    status: 'PAID',
    amount: 500000,
    paymentMethod: 'VNPay',
    transactionRef: 'TXN-HD_TEST_01',
    signature: 'deadbeef'.repeat(8),
  });
  assert.equal(invalidRes.status, 401);
  assert.equal((invalidRes.body?.error as { code?: string })?.code, 'INVALID_PAYMENT_SIGNATURE');
  assert.equal(dbCalled, false);

  const validSig = createHmac('sha256', env.VNPAY_WEBHOOK_SECRET)
    .update('HD_TEST_01:500000:VNPay:TXN-HD_TEST_01:PAID')
    .digest('hex');

  const tamperedRes = await postJson('/api/v1/member-portal/store/webhook', {
    maHoaDon: 'HD_TEST_01',
    status: 'PAID',
    amount: 1000,
    paymentMethod: 'VNPay',
    transactionRef: 'TXN-HD_TEST_01',
    signature: validSig,
  });
  assert.equal(tamperedRes.status, 401);
  assert.equal(dbCalled, false);

  const okRes = await postJson('/api/v1/member-portal/store/webhook', {
    maHoaDon: 'HD_TEST_01',
    status: 'PAID',
    amount: 500000,
    paymentMethod: 'VNPay',
    transactionRef: 'TXN-HD_TEST_01',
    signature: validSig,
  });
  assert.equal(okRes.status, 200);
  assert.equal(dbCalled, true);
});

test('F-REV-02: authRateLimiters enforces 429 with Vietnamese message after account threshold', async () => {
  clearAuthRateLimitBuckets();
  for (let i = 0; i < 8; i += 1) {
    const res = await postJson('/api/v1/auth/login', {
      identifier: 'ratelimit-test@example.com',
      password: 'wrong-password',
    });
    assert.notEqual(res.status, 429);
  }

  const blocked = await postJson('/api/v1/auth/login', {
    identifier: 'ratelimit-test@example.com',
    password: 'wrong-password',
  });
  assert.equal(blocked.status, 429);
  assert.equal((blocked.body?.error as { code?: string })?.code, 'RATE_LIMIT_EXCEEDED');
  assert.ok(blocked.headers.get('retry-after'));
  clearAuthRateLimitBuckets();
});

test('F-REV-10: errorHandler maps PostgreSQL P0001 business exceptions without leaking SQL', () => {
  const captured: { status?: number; body?: unknown } = {};
  const fakeRes = {
    status(code: number) {
      captured.status = code;
      return this;
    },
    json(body: unknown) {
      captured.body = body;
      return this;
    },
  };

  errorHandler(
    { code: 'P0001', message: 'Chi nhánh CN01 đã đầy sức chứa' },
    {} as never,
    fakeRes as never,
    () => undefined,
  );
  assert.equal(captured.status, 409);
  assert.deepEqual(captured.body, {
    success: false,
    error: {
      code: 'BUSINESS_CONFLICT',
      message: 'Chi nhánh CN01 đã đầy sức chứa',
    },
  });
});
