import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import type { Server } from 'node:http';
import type { Request, Response } from 'express';
import { ZodError, z } from 'zod';
import { createApp } from '../src/app.js';
import { closeDatabasePool } from '../src/config/database.js';
import { requireAuth } from '../src/middleware/auth.middleware.js';
import { requireBranchScope } from '../src/middleware/branchScope.middleware.js';
import { errorHandler } from '../src/middleware/error.middleware.js';
import { requireRole } from '../src/middleware/rbac.middleware.js';
import { authService } from '../src/modules/auth/auth.service.js';
import { ROLES } from '../src/types/roles.js';
import { AppError } from '../src/utils/appError.js';

function createMockRes() {
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe('Backend Foundation Tests', () => {
  let server: Server;
  let baseUrl: string;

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
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    await closeDatabasePool();
  });

  it('GET /api/v1/health reports liveness and actual DB connectivity status', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const json = (await res.json()) as {
      success: boolean;
      data: { service: string; status: string; database: { connected: boolean } };
    };
    assert.equal(json.success, true);
    assert.equal(json.data.service, 'fitnesslife-server');
    assert.equal(typeof json.data.database.connected, 'boolean');
    assert.ok(json.data.status === 'ok' || json.data.status === 'degraded');
  });

  it('GET /api/v1/ready returns 503 when PostgreSQL is unavailable (or 200 when connected)', async () => {
    const res = await fetch(`${baseUrl}/ready`);
    const json = (await res.json()) as { success: boolean; error?: { code: string } };
    if (res.status === 503) {
      assert.equal(json.success, false);
      assert.equal(json.error?.code, 'DATABASE_UNAVAILABLE');
    } else {
      assert.equal(res.status, 200);
      assert.equal(json.success, true);
    }
  });

  it('keeps the original branch routes available behind authentication', async () => {
    const legacyBaseUrl = baseUrl.replace('/api/v1', '/api/branch');
    const requests: Array<[string, RequestInit?]> = [
      ['/dashboard/overview'],
      ['/invoices'],
      ['/invoices/INV001'],
      ['/invoices/INV001/cancel', { method: 'POST' }],
      ['/inventory/stock'],
      ['/inventory/branches'],
      ['/inventory/transfers'],
      ['/inventory/transfers', { method: 'POST' }],
      ['/inventory/transfers/TRF001/review', { method: 'POST' }],
      ['/member-care/services/toggle', { method: 'PATCH' }],
      ['/member-care/services'],
      ['/member-care/lists'],
      ['/member-care/pt-performance'],
    ];

    for (const [path, init] of requests) {
      const res = await fetch(`${legacyBaseUrl}${path}`, init);
      assert.equal(res.status, 401, `${init?.method ?? 'GET'} ${path} should require authentication`);
      const json = (await res.json()) as { success: boolean; error: { code: string } };
      assert.equal(json.success, false);
      assert.equal(json.error.code, 'UNAUTHORIZED');
    }
  });

  it('blocks unauthorized roles from branch dashboard routes before database access', async () => {
    const token = authService.issueToken({
      userId: 'HV001',
      role: ROLES.MEMBER,
      branchId: 'CN01',
    });
    const res = await fetch(`${baseUrl}/dashboard/overview`, {
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 403);
    const json = (await res.json()) as { success: boolean; error: { code: string } };
    assert.equal(json.success, false);
    assert.equal(json.error.code, 'FORBIDDEN');
  });

  it('rejects cross-branch requests and invalid dashboard dates before database access', async () => {
    const token = authService.issueToken({
      userId: 'NV001',
      role: ROLES.BRANCH_MANAGER,
      branchId: 'CN01',
    });
    const headers = { authorization: `Bearer ${token}` };

    const crossBranchRes = await fetch(`${baseUrl}/dashboard/overview?branchId=CN02`, { headers });
    assert.equal(crossBranchRes.status, 403);
    const crossBranchJson = (await crossBranchRes.json()) as {
      success: boolean;
      error: { code: string };
    };
    assert.equal(crossBranchJson.error.code, 'BRANCH_ACCESS_DENIED');

    const invalidDateRes = await fetch(`${baseUrl}/dashboard/overview?date=not-a-date`, { headers });
    assert.equal(invalidDateRes.status, 400);
    const invalidDateJson = (await invalidDateRes.json()) as {
      success: boolean;
      error: { code: string };
    };
    assert.equal(invalidDateJson.error.code, 'VALIDATION_ERROR');

    const invalidRangeRes = await fetch(
      `${baseUrl}/dashboard/overview?revenueFrom=2026-12-09&revenueTo=2026-12-08`,
      { headers },
    );
    assert.equal(invalidRangeRes.status, 400);
    const invalidRangeJson = (await invalidRangeRes.json()) as {
      success: boolean;
      error: { code: string };
    };
    assert.equal(invalidRangeJson.error.code, 'VALIDATION_ERROR');
  });

  it('validates invoice filters and multi-item transfer input before database access', async () => {
    const token = authService.issueToken({
      userId: 'NV001',
      role: ROLES.BRANCH_MANAGER,
      branchId: 'CN01',
    });
    const headers = {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
    };

    const invoiceRes = await fetch(`${baseUrl}/invoices?status=unknown`, { headers });
    assert.equal(invoiceRes.status, 400);
    const invoiceJson = (await invoiceRes.json()) as { error: { code: string } };
    assert.equal(invoiceJson.error.code, 'VALIDATION_ERROR');

    const transferRes = await fetch(`${baseUrl}/inventory/transfers`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        fromBranchId: 'CN01',
        toBranchId: 'CN02',
        items: [{ productId: 'SP001', quantity: 0 }],
      }),
    });
    assert.equal(transferRes.status, 400);
    const transferJson = (await transferRes.json()) as { error: { code: string } };
    assert.equal(transferJson.error.code, 'VALIDATION_ERROR');

    const crossBranchTransferRes = await fetch(`${baseUrl}/inventory/transfers`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        fromBranchId: 'CN02',
        toBranchId: 'CN03',
        items: [{ productId: 'SP001', quantity: 1 }],
      }),
    });
    assert.equal(crossBranchTransferRes.status, 403);
    const crossBranchTransferJson = (await crossBranchTransferRes.json()) as {
      error: { code: string };
    };
    assert.equal(crossBranchTransferJson.error.code, 'BRANCH_ACCESS_DENIED');
  });

  it('returns 404 JSON envelope for unknown routes', async () => {
    const res = await fetch(`${baseUrl}/does-not-exist`);
    assert.equal(res.status, 404);
    const json = (await res.json()) as { success: boolean; error: { code: string } };
    assert.equal(json.success, false);
    assert.equal(json.error.code, 'NOT_FOUND');
  });

  it('centralized errorHandler formats AppError, ZodError, and PostgreSQL constraint errors', () => {
    const res1 = createMockRes();
    errorHandler(new AppError(409, 'CONFLICT', 'Conflict detected'), {} as Request, res1 as unknown as Response, () => {});
    assert.equal(res1.statusCode, 409);
    assert.deepEqual(res1.body, {
      success: false,
      error: { code: 'CONFLICT', message: 'Conflict detected' },
    });

    let zodErr: unknown;
    try {
      z.object({ email: z.string().email() }).parse({ email: 'bad' });
    } catch (e) {
      zodErr = e;
    }
    assert.ok(zodErr instanceof ZodError);
    const res2 = createMockRes();
    errorHandler(zodErr, {} as Request, res2 as unknown as Response, () => {});
    assert.equal(res2.statusCode, 400);
    assert.equal((res2.body as { error: { code: string } }).error.code, 'VALIDATION_ERROR');

    const res3 = createMockRes();
    errorHandler({ code: '23505', constraint: 'uq_test' }, {} as Request, res3 as unknown as Response, () => {});
    assert.equal(res3.statusCode, 409);
    assert.equal((res3.body as { error: { code: string } }).error.code, 'DUPLICATE_RECORD');
  });

  it('requireAuth rejects missing/invalid tokens and attaches req.user for valid JWT', () => {
    const missingReq = { headers: {} } as Request;
    let capturedErr: unknown;
    requireAuth(missingReq, {} as Response, (err?: unknown) => {
      capturedErr = err;
    });
    assert.ok(capturedErr instanceof AppError);
    assert.equal(capturedErr.statusCode, 401);

    const token = authService.issueToken({
      userId: 'NV001',
      role: ROLES.FRONT_DESK,
      branchId: 'CN01',
      displayName: 'Test Staff',
    });
    const validReq = { headers: { authorization: `Bearer ${token}` } } as Request;
    let validErr: unknown;
    requireAuth(validReq, {} as Response, (err?: unknown) => {
      validErr = err;
    });
    assert.equal(validErr, undefined);
    assert.equal(validReq.user?.userId, 'NV001');
    assert.equal(validReq.user?.role, ROLES.FRONT_DESK);
    assert.equal(validReq.user?.branchId, 'CN01');
  });

  it('requireRole enforces allowed roles', () => {
    const middleware = requireRole(ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS);

    const deniedReq = { user: { userId: 'HV001', role: ROLES.MEMBER } } as Request;
    let deniedErr: unknown;
    middleware(deniedReq, {} as Response, (err?: unknown) => {
      deniedErr = err;
    });
    assert.ok(deniedErr instanceof AppError);
    assert.equal(deniedErr.statusCode, 403);
    assert.equal(deniedErr.code, 'FORBIDDEN');

    const allowedReq = { user: { userId: 'NV002', role: ROLES.BRANCH_MANAGER, branchId: 'CN01' } } as Request;
    let allowedErr: unknown;
    middleware(allowedReq, {} as Response, (err?: unknown) => {
      allowedErr = err;
    });
    assert.equal(allowedErr, undefined);
  });

  it('requireBranchScope blocks cross-branch access for branch-scoped roles but allows headquarters', () => {
    const middleware = requireBranchScope('branchId');

    const crossBranchReq = {
      user: { userId: 'NV003', role: ROLES.FRONT_DESK, branchId: 'CN01' },
      params: { branchId: 'CN02' },
      query: {},
      body: {},
    } as unknown as Request;
    let crossErr: unknown;
    middleware(crossBranchReq, {} as Response, (err?: unknown) => {
      crossErr = err;
    });
    assert.ok(crossErr instanceof AppError);
    assert.equal(crossErr.statusCode, 403);
    assert.equal(crossErr.code, 'BRANCH_ACCESS_DENIED');

    const sameBranchReq = {
      user: { userId: 'NV003', role: ROLES.FRONT_DESK, branchId: 'CN01' },
      params: { branchId: 'CN01' },
      query: {},
      body: {},
    } as unknown as Request;
    let sameErr: unknown;
    middleware(sameBranchReq, {} as Response, (err?: unknown) => {
      sameErr = err;
    });
    assert.equal(sameErr, undefined);

    const hqReq = {
      user: { userId: 'HQ001', role: ROLES.HEADQUARTERS },
      params: { branchId: 'CN02' },
      query: {},
      body: {},
    } as unknown as Request;
    let hqErr: unknown;
    middleware(hqReq, {} as Response, (err?: unknown) => {
      hqErr = err;
    });
    assert.equal(hqErr, undefined);
  });
});

