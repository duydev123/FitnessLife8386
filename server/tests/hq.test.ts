import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app.js';
import { closeDatabasePool, dbPool } from '../src/config/database.js';
import { authService } from '../src/modules/auth/auth.service.js';
import { ROLES } from '../src/types/roles.js';

const TEST_BRANCH_ID = 'CNT99';
const TEST_PACKAGE_ID = 'GDVT99';
const TEST_PRODUCT_ID = 'SPT99';
const TEST_STAFF_ID = 'NVT999';

async function cleanupTestArtifacts(): Promise<void> {
  await dbPool.query(`DELETE FROM LICH_HEN_PT WHERE MaNhanVien = $1`, [TEST_STAFF_ID]);
  await dbPool.query(`DELETE FROM LICH_SU_CONG_TAC WHERE MaNhanVien = $1`, [TEST_STAFF_ID]);
  await dbPool.query(`DELETE FROM NHAN_VIEN WHERE MaNhanVien = $1`, [TEST_STAFF_ID]);
  await dbPool.query(`DELETE FROM DICH_VU_CHI_NHANH WHERE MaGoi = $1 OR MaChiNhanh = $2`, [
    TEST_PACKAGE_ID,
    TEST_BRANCH_ID,
  ]);
  await dbPool.query(`DELETE FROM GOI_DICH_VU WHERE MaGoi = $1`, [TEST_PACKAGE_ID]);
  await dbPool.query(`DELETE FROM SAN_PHAM WHERE MaSanPham = $1`, [TEST_PRODUCT_ID]);
  await dbPool.query(`DELETE FROM CHI_NHANH WHERE MaChiNhanh = $1`, [TEST_BRANCH_ID]);
}

describe('Headquarters (Ban Giám đốc - Nhiệm vụ 6) End-to-End Tests', () => {
  let server: Server;
  let baseUrl: string;
  let hqHeaders: Record<string, string>;
  let managerHeaders: Record<string, string>;
  let memberHeaders: Record<string, string>;

  before(async () => {
    await cleanupTestArtifacts();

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

    const hqToken = authService.issueToken({
      userId: 'HQ001',
      role: ROLES.HEADQUARTERS,
      displayName: 'Ban Giám đốc',
    });
    const managerToken = authService.issueToken({
      userId: 'NV001',
      role: ROLES.BRANCH_MANAGER,
      branchId: 'CN01',
      displayName: 'Quản lý CN01',
    });
    const memberToken = authService.issueToken({
      userId: 'HV00001',
      role: ROLES.MEMBER,
      branchId: 'CN01',
    });

    hqHeaders = {
      authorization: `Bearer ${hqToken}`,
      'content-type': 'application/json',
    };
    managerHeaders = {
      authorization: `Bearer ${managerToken}`,
      'content-type': 'application/json',
    };
    memberHeaders = {
      authorization: `Bearer ${memberToken}`,
      'content-type': 'application/json',
    };
  });

  after(async () => {
    await cleanupTestArtifacts();
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    await closeDatabasePool();
  });

  it('enforces 401/403 RBAC across HQ endpoints while allowing authenticated catalog reads', async () => {
    const unauthRes = await fetch(`${baseUrl}/hq/overview`);
    assert.equal(unauthRes.status, 401);

    const forbiddenPaths: Array<[string, RequestInit?]> = [
      ['/hq/overview'],
      ['/hq/catalog/summary'],
      ['/hq/staff'],
      ['/hq/employees'],
      ['/hq/payroll'],
      ['/staff'],
      ['/reports/hq-overview'],
      ['/reports/payroll'],
      ['/branches', { method: 'POST', body: JSON.stringify({}) }],
      ['/memberships/packages', { method: 'POST', body: JSON.stringify({}) }],
      ['/memberships/tiers/SILVER', { method: 'PATCH', body: JSON.stringify({}) }],
      ['/inventory/products', { method: 'POST', body: JSON.stringify({}) }],
    ];

    for (const [p, init] of forbiddenPaths) {
      const res = await fetch(`${baseUrl}${p}`, {
        ...init,
        headers: managerHeaders,
      });
      assert.equal(res.status, 403, `Expected 403 for BRANCH_MANAGER on ${init?.method ?? 'GET'} ${p}`);
    }

    const memberForbidden = await fetch(`${baseUrl}/hq/overview`, { headers: memberHeaders });
    assert.equal(memberForbidden.status, 403);

    // Authenticated non-HQ staff can still read shared catalog endpoints
    for (const readPath of ['/branches', '/memberships/packages', '/memberships/tiers', '/inventory/products']) {
      const res = await fetch(`${baseUrl}${readPath}`, { headers: managerHeaders });
      assert.equal(res.status, 200, `Expected 200 on ${readPath}`);
    }
  });

  it('Screen 1 (hq-overview): serves KPIs, 12-branch ranking, UNRANKED tier distribution, Top 5 packages (6m), and MV refresh', async () => {
    // 1. Current month overview
    const res1 = await fetch(`${baseUrl}/hq/overview?period=current`, { headers: hqHeaders });
    assert.equal(res1.status, 200);
    const body1 = (await res1.json()) as {
      success: boolean;
      data: {
        period: { type: string; source: string };
        kpis: {
          totalRevenue: number;
          totalMembers: number;
          rankedMembers: number;
          unrankedMembers: number;
          totalBranches: number;
          totalCapacity: number;
        };
        branchRevenues: Array<{ rank: number; branchId: string; capacity: number; revenue: number }>;
        tierDistribution: {
          totalMembers: number;
          items: Array<{ tierCode: string; tierName: string; memberCount: number; percentage: number }>;
        };
        topPackages6m: { items: Array<{ rank: number; packageId: string; revenue: number }> };
      };
    };
    assert.equal(body1.success, true);
    assert.equal(body1.data.period.type, 'this_month');
    assert.ok(body1.data.branchRevenues.length >= 12);
    assert.equal(body1.data.branchRevenues[0]?.rank, 1);
    assert.ok(body1.data.kpis.totalCapacity > 0);
    assert.ok(body1.data.kpis.totalMembers >= 70_000);

    // Explicitly verify "Chưa có hạng" (UNRANKED) in tier distribution
    const unrankedItem = body1.data.tierDistribution.items.find((t) => t.tierCode === 'UNRANKED');
    assert.ok(unrankedItem, 'tierDistribution must include UNRANKED ("Chưa có hạng")');
    assert.equal(unrankedItem.tierName, 'Chưa có hạng');
    assert.equal(
      body1.data.kpis.rankedMembers + body1.data.kpis.unrankedMembers,
      body1.data.tierDistribution.totalMembers,
    );
    assert.equal(unrankedItem.memberCount, body1.data.kpis.unrankedMembers);

    const tierCodes = body1.data.tierDistribution.items.map((t) => t.tierCode);
    for (const expected of ['UNRANKED', 'SILVER', 'GOLD', 'PLATINUM']) {
      assert.ok(tierCodes.includes(expected), `Missing tier ${expected}`);
    }

    assert.ok(body1.data.topPackages6m.items.length <= 5 && body1.data.topPackages6m.items.length > 0);

    // 2. Closed previous month via alias /reports/hq-overview -> uses materialized_view
    const resPrev = await fetch(`${baseUrl}/reports/hq-overview?period=previous`, { headers: hqHeaders });
    assert.equal(resPrev.status, 200);
    const prevJson = (await resPrev.json()) as { data: { period: { type: string; source: string } } };
    assert.equal(prevJson.data.period.type, 'last_month');
    assert.equal(prevJson.data.period.source, 'materialized_view');

    // 3. Invalid custom range rejected with 400
    const badRange = await fetch(
      `${baseUrl}/hq/overview?period=custom&from=2026-06-15&to=2026-06-01`,
      { headers: hqHeaders },
    );
    assert.equal(badRange.status, 400);

    // 4. Refresh reporting Materialized Views
    const refreshRes = await fetch(`${baseUrl}/hq/overview/refresh`, {
      method: 'POST',
      headers: hqHeaders,
    });
    assert.equal(refreshRes.status, 200);
    const refreshJson = (await refreshRes.json()) as { data: { refreshedViews: string[] } };
    assert.deepEqual(refreshJson.data.refreshedViews, [
      'mv_doanh_thu_thang_chinhanh',
      'mv_thong_ke_checkin_thang',
    ]);
  });

  it('Screen 2 (hq-catalog): performs full CRUD, integrity-checked deletes, and monotonic tier validation', async () => {
    const sumRes = await fetch(`${baseUrl}/hq/catalog/summary`, { headers: hqHeaders });
    assert.equal(sumRes.status, 200);
    const sumJson = (await sumRes.json()) as {
      data: { branchesCount: number; packagesCount: number; productsCount: number; tiersCount: number };
    };
    assert.ok(sumJson.data.branchesCount >= 12);
    assert.ok(sumJson.data.packagesCount >= 10);
    assert.ok(sumJson.data.productsCount >= 10);
    assert.equal(sumJson.data.tiersCount, 3);

    // ---- Branches CRUD ----
    const createBrRes = await fetch(`${baseUrl}/hq/branches`, {
      method: 'POST',
      headers: hqHeaders,
      body: JSON.stringify({
        branchId: TEST_BRANCH_ID,
        branchName: 'Chi nhánh Test HQ 99',
        status: 'Đang hoạt động',
        address: '99 Nguyễn Huệ, Quận 1, TP.HCM',
        phone: '0909998877',
        openTime: '06:00',
        closeTime: '22:00',
        capacity: 180,
      }),
    });
    assert.equal(createBrRes.status, 201);
    const createdBr = (await createBrRes.json()) as {
      data: { branchId: string; capacity: number; referenced: boolean };
    };
    assert.equal(createdBr.data.branchId, TEST_BRANCH_ID);
    assert.equal(createdBr.data.capacity, 180);
    assert.equal(createdBr.data.referenced, false);

    // Invalid hours update -> 400
    const badHoursRes = await fetch(`${baseUrl}/branches/${TEST_BRANCH_ID}`, {
      method: 'PATCH',
      headers: hqHeaders,
      body: JSON.stringify({ openTime: '23:00' }),
    });
    assert.equal(badHoursRes.status, 400);

    // Valid update via /branches/:branchId alias
    const updBrRes = await fetch(`${baseUrl}/branches/${TEST_BRANCH_ID}`, {
      method: 'PATCH',
      headers: hqHeaders,
      body: JSON.stringify({ capacity: 220, status: 'Tạm dừng' }),
    });
    assert.equal(updBrRes.status, 200);
    const updBr = (await updBrRes.json()) as { data: { capacity: number; status: string } };
    assert.equal(updBr.data.capacity, 220);
    assert.equal(updBr.data.status, 'Tạm dừng');

    // Referenced branch CN01 cannot be deleted -> 409
    const delRefBr = await fetch(`${baseUrl}/hq/branches/CN01`, {
      method: 'DELETE',
      headers: hqHeaders,
    });
    assert.equal(delRefBr.status, 409);

    // Unreferenced test branch deletes cleanly -> 200
    const delBrRes = await fetch(`${baseUrl}/branches/${TEST_BRANCH_ID}`, {
      method: 'DELETE',
      headers: hqHeaders,
    });
    assert.equal(delBrRes.status, 200);

    // ---- Service Packages CRUD ----
    // PT package without ptSessions -> 400
    const badPtPkg = await fetch(`${baseUrl}/hq/packages`, {
      method: 'POST',
      headers: hqHeaders,
      body: JSON.stringify({
        packageId: TEST_PACKAGE_ID,
        packageName: 'Gói PT Test Thiếu Số Buổi',
        category: 'PT',
        durationDays: 60,
        unitPrice: 5_000_000,
      }),
    });
    assert.equal(badPtPkg.status, 400);

    // Valid PT package ('PT' normalized to 'PT 1-1' with categoryLabel 'PT')
    const createPkgRes = await fetch(`${baseUrl}/hq/packages`, {
      method: 'POST',
      headers: hqHeaders,
      body: JSON.stringify({
        packageId: TEST_PACKAGE_ID,
        packageName: 'Gói PT 1-1 Test HQ 20 Buổi',
        category: 'PT',
        durationDays: 90,
        ptSessions: 20,
        unitPrice: 12_000_000,
      }),
    });
    assert.equal(createPkgRes.status, 201);
    const createdPkg = (await createPkgRes.json()) as {
      data: { packageId: string; category: string; categoryLabel: string; ptSessions: number };
    };
    assert.equal(createdPkg.data.category, 'PT 1-1');
    assert.equal(createdPkg.data.categoryLabel, 'PT');
    assert.equal(createdPkg.data.ptSessions, 20);

    const updPkgRes = await fetch(`${baseUrl}/memberships/packages/${TEST_PACKAGE_ID}`, {
      method: 'PATCH',
      headers: hqHeaders,
      body: JSON.stringify({ ptSessions: 24, unitPrice: 13_500_000 }),
    });
    assert.equal(updPkgRes.status, 200);

    // Referenced package delete blocked -> 409
    const listPkgRes = await fetch(`${baseUrl}/hq/packages?pageSize=20`, { headers: hqHeaders });
    const listPkgJson = (await listPkgRes.json()) as {
      data: { items: Array<{ packageId: string; referenced: boolean }> };
    };
    const refPkg = listPkgJson.data.items.find((p) => p.referenced);
    if (refPkg) {
      const delRefPkg = await fetch(`${baseUrl}/hq/packages/${refPkg.packageId}`, {
        method: 'DELETE',
        headers: hqHeaders,
      });
      assert.equal(delRefPkg.status, 409);
    }

    const delPkgRes = await fetch(`${baseUrl}/memberships/packages/${TEST_PACKAGE_ID}`, {
      method: 'DELETE',
      headers: hqHeaders,
    });
    assert.equal(delPkgRes.status, 200);

    // ---- Retail Products CRUD ----
    const createProdRes = await fetch(`${baseUrl}/hq/products`, {
      method: 'POST',
      headers: hqHeaders,
      body: JSON.stringify({
        productId: TEST_PRODUCT_ID,
        productName: 'Whey Isolate Test HQ 99',
        productType: 'Thực phẩm bổ sung',
        unitPrice: 1_650_000,
      }),
    });
    assert.equal(createProdRes.status, 201);

    const updProdRes = await fetch(`${baseUrl}/inventory/products/${TEST_PRODUCT_ID}`, {
      method: 'PATCH',
      headers: hqHeaders,
      body: JSON.stringify({ unitPrice: 1_750_000 }),
    });
    assert.equal(updProdRes.status, 200);

    const listProdRes = await fetch(`${baseUrl}/hq/products?pageSize=20`, { headers: hqHeaders });
    const listProdJson = (await listProdRes.json()) as {
      data: { items: Array<{ productId: string; referenced: boolean }> };
    };
    const refProd = listProdJson.data.items.find((p) => p.referenced);
    if (refProd) {
      const delRefProd = await fetch(`${baseUrl}/hq/products/${refProd.productId}`, {
        method: 'DELETE',
        headers: hqHeaders,
      });
      assert.equal(delRefProd.status, 409);
    }

    const delProdRes = await fetch(`${baseUrl}/inventory/products/${TEST_PRODUCT_ID}`, {
      method: 'DELETE',
      headers: hqHeaders,
    });
    assert.equal(delProdRes.status, 200);

    // ---- Membership Tiers ----
    const tiersRes = await fetch(`${baseUrl}/hq/tiers`, { headers: hqHeaders });
    assert.equal(tiersRes.status, 200);
    const tiersJson = (await tiersRes.json()) as {
      data: Array<{
        tierId: string;
        spendThreshold: number;
        discountRate: number;
        discountPercent: number;
        pointsPolicy: string;
      }>;
    };
    const silver = tiersJson.data.find((t) => t.tierId === 'SILVER');
    const gold = tiersJson.data.find((t) => t.tierId === 'GOLD');
    assert.ok(silver && gold);
    assert.ok(gold.pointsPolicy.includes('100.000 VNĐ'));

    // Reject GOLD threshold <= SILVER threshold -> 400
    const badTierOrder = await fetch(`${baseUrl}/hq/tiers/GOLD`, {
      method: 'PATCH',
      headers: hqHeaders,
      body: JSON.stringify({
        spendThreshold: silver.spendThreshold,
        discountRate: gold.discountRate,
      }),
    });
    assert.equal(badTierOrder.status, 400);

    // Valid round-trip update preserving original values
    const okTierRes = await fetch(`${baseUrl}/memberships/tiers/GOLD`, {
      method: 'PATCH',
      headers: hqHeaders,
      body: JSON.stringify({
        spendThreshold: gold.spendThreshold,
        discountPercent: gold.discountPercent,
      }),
    });
    assert.equal(okTierRes.status, 200);
  });

  it('Screen 3 (hq-hr-transfers): manages staff lifecycle and enforces CN-23 max 5 transfers/month', async () => {
    const listRes = await fetch(`${baseUrl}/hq/staff?pageSize=5`, { headers: hqHeaders });
    assert.equal(listRes.status, 200);
    const listJson = (await listRes.json()) as {
      data: {
        kpis: { totalStaff: number; trainersCount: number; frontDeskCount: number; managersCount: number };
        items: Array<{ staffId: string; maxMonthlyTransfers: number }>;
      };
    };
    assert.ok(listJson.data.kpis.totalStaff > 0);
    assert.equal(
      listJson.data.kpis.totalStaff,
      listJson.data.kpis.trainersCount + listJson.data.kpis.frontDeskCount + listJson.data.kpis.managersCount,
    );

    // Alias /hq/employees and /staff work identically
    const empAliasRes = await fetch(`${baseUrl}/hq/employees?pageSize=2`, { headers: hqHeaders });
    assert.equal(empAliasRes.status, 200);
    const staffAliasRes = await fetch(`${baseUrl}/staff?pageSize=2`, { headers: hqHeaders });
    assert.equal(staffAliasRes.status, 200);

    // Create test trainer NVT999 starting 2 months ago so transfers this month count cleanly
    const createStaffRes = await fetch(`${baseUrl}/hq/staff`, {
      method: 'POST',
      headers: hqHeaders,
      body: JSON.stringify({
        staffId: TEST_STAFF_ID,
        branchId: 'CN01',
        fullName: 'HLV Kiểm Thử Điều Chuyển',
        phone: '0987999888',
        email: 'nvt999.hqtest@fitnesslife.vn',
        cccd: '079099998888',
        gender: 'Nam',
        birthDate: '1996-05-15',
        address: 'Quận 1, TP.HCM',
        role: 'Huấn luyện viên',
        baseSalary: 10_000_000,
        startDate: '2025-01-10',
      }),
    });
    assert.equal(createStaffRes.status, 201);
    const createdStaff = (await createStaffRes.json()) as {
      data: { staffId: string; role: string; monthlyTransfers: number; workHistory: unknown[] };
    };
    assert.equal(createdStaff.data.staffId, TEST_STAFF_ID);
    assert.equal(createdStaff.data.role, 'HLV');
    assert.equal(createdStaff.data.monthlyTransfers, 0);
    assert.equal(createdStaff.data.workHistory.length, 1);

    // Update staff via /staff/:staffId
    const updStaffRes = await fetch(`${baseUrl}/staff/${TEST_STAFF_ID}`, {
      method: 'PATCH',
      headers: hqHeaders,
      body: JSON.stringify({ baseSalary: 11_500_000 }),
    });
    assert.equal(updStaffRes.status, 200);
    const updStaff = (await updStaffRes.json()) as { data: { baseSalary: number } };
    assert.equal(updStaff.data.baseSalary, 11_500_000);

    // Transfer to same branch is rejected by stored procedure -> 400
    const sameBranchTransfer = await fetch(`${baseUrl}/hq/staff/${TEST_STAFF_ID}/transfer`, {
      method: 'POST',
      headers: hqHeaders,
      body: JSON.stringify({ toBranchId: 'CN01' }),
    });
    assert.equal(sameBranchTransfer.status, 400);

    // Backdated transfer before current startDate is rejected -> 400
    const backdatedTransfer = await fetch(`${baseUrl}/hq/staff/${TEST_STAFF_ID}/transfer`, {
      method: 'POST',
      headers: hqHeaders,
      body: JSON.stringify({ toBranchId: 'CN02', effectiveDate: '2024-01-01' }),
    });
    assert.equal(backdatedTransfer.status, 400);

    // Fetch active branches to alternate across 5 valid transfers in the current month
    const activeBrRes = await fetch(
      `${baseUrl}/hq/branches?status=${encodeURIComponent('Đang hoạt động')}&pageSize=20`,
      { headers: hqHeaders },
    );
    const activeBrJson = (await activeBrRes.json()) as {
      data: { items: Array<{ branchId: string }> };
    };
    const otherActive = activeBrJson.data.items
      .map((b) => b.branchId)
      .filter((id) => id !== 'CN01');
    assert.ok(otherActive.length >= 2, 'Need at least 2 active branches other than CN01');
    const bA = otherActive[0] as string;
    const bB = otherActive[1] as string;

    const targets = [bA, bB, bA, bB, bA];
    for (let i = 0; i < targets.length; i++) {
      const trRes = await fetch(`${baseUrl}/hq/staff/${TEST_STAFF_ID}/transfer`, {
        method: 'POST',
        headers: hqHeaders,
        body: JSON.stringify({ toBranchId: targets[i] }),
      });
      assert.equal(trRes.status, 201, `Transfer #${i + 1} should succeed`);
      const trJson = (await trRes.json()) as {
        data: { monthlyTransfersAfter: number; remainingTransfersAfter: number; toBranchId: string };
      };
      assert.equal(trJson.data.monthlyTransfersAfter, i + 1);
      assert.equal(trJson.data.remainingTransfersAfter, 5 - (i + 1));
      assert.equal(trJson.data.toBranchId, targets[i]);
    }

    // 6th transfer in the same month MUST fail with 409 TRANSFER_LIMIT_REACHED (CN-23)
    const sixthRes = await fetch(`${baseUrl}/hq/staff/${TEST_STAFF_ID}/transfer`, {
      method: 'POST',
      headers: hqHeaders,
      body: JSON.stringify({ toBranchId: bB }),
    });
    assert.equal(sixthRes.status, 409);
    const sixthJson = (await sixthRes.json()) as { error: { code: string } };
    assert.equal(sixthJson.error.code, 'TRANSFER_LIMIT_REACHED');

    // Verify transfer history has 1 initial + 5 transfers = 6 records (1 active, 5 ended)
    const histRes = await fetch(
      `${baseUrl}/hq/staff/transfer-history?staffId=${TEST_STAFF_ID}&pageSize=20`,
      { headers: hqHeaders },
    );
    assert.equal(histRes.status, 200);
    const histJson = (await histRes.json()) as {
      data: { total: number; items: Array<{ status: string }> };
    };
    assert.equal(histJson.data.total, 6);
    assert.equal(histJson.data.items.filter((h) => h.status === 'Hiện tại').length, 1);
    assert.equal(histJson.data.items.filter((h) => h.status === 'Đã kết thúc').length, 5);
  });

  it('Screen 4 (hq-payroll-commission): calculates dynamic payroll, PT commissions, branch allocations, reconciliation, and CSV exports', async () => {
    // Remove NVT999 first so reconciliation checks purely seeded staff or clean state
    await cleanupTestArtifacts();

    const payRes = await fetch(`${baseUrl}/hq/payroll?pageSize=5`, { headers: hqHeaders });
    assert.equal(payRes.status, 200);
    const payJson = (await payRes.json()) as {
      data: {
        period: { month: number; year: number; half: string };
        kpis: {
          totalPayroll: number;
          totalBaseSalary: number;
          totalPtCommission: number;
          staffCount: number;
        };
        summary: { items: Array<{ staffId: string; totalIncome: number }> };
        branchAllocations: Array<{ branchId: string; totalBranchPayroll: number }>;
      };
    };
    assert.equal(
      payJson.data.kpis.totalPayroll,
      payJson.data.kpis.totalBaseSalary + payJson.data.kpis.totalPtCommission,
    );
    assert.ok(payJson.data.branchAllocations.length >= 12);
    assert.ok(payJson.data.summary.items.length > 0);

    const firstStaffId = payJson.data.summary.items[0]?.staffId;
    assert.ok(firstStaffId);

    // Staff payroll detail drawer
    const detailRes = await fetch(`${baseUrl}/hq/payroll/staff/${firstStaffId}`, {
      headers: hqHeaders,
    });
    assert.equal(detailRes.status, 200);
    const detailJson = (await detailRes.json()) as {
      data: { staffId: string; baseSalary: number; ptCommission: number; totalIncome: number };
    };
    assert.equal(detailJson.data.staffId, firstStaffId);
    assert.equal(detailJson.data.totalIncome, detailJson.data.baseSalary + detailJson.data.ptCommission);

    // Commissions list (eligible filter)
    const commRes = await fetch(`${baseUrl}/hq/payroll/commissions?status=eligible&pageSize=5`, {
      headers: hqHeaders,
    });
    assert.equal(commRes.status, 200);
    const commJson = (await commRes.json()) as {
      data: { items: Array<{ reconcileStatus: string; commissionAmount: number }> };
    };
    for (const item of commJson.data.items) {
      assert.equal(item.reconcileStatus, 'Đã đối chiếu');
      assert.equal(item.commissionAmount, 50_000);
    }

    // Branch allocation endpoint
    const brPayRes = await fetch(`${baseUrl}/reports/payroll/branches?half=h1`, {
      headers: hqHeaders,
    });
    assert.equal(brPayRes.status, 200);

    // Stateless cross-check reconciliation against fn_tinh_hoa_hong_pt_thang (UIDEC-07)
    const recRes = await fetch(`${baseUrl}/hq/payroll/reconcile`, {
      method: 'POST',
      headers: hqHeaders,
      body: JSON.stringify({
        month: payJson.data.period.month,
        year: payJson.data.period.year,
        commissionRate: 50_000,
      }),
    });
    assert.equal(recRes.status, 200);
    const recJson = (await recRes.json()) as {
      data: { consistent: boolean; mismatchCount: number; trainersChecked: number };
    };
    assert.equal(recJson.data.consistent, true);
    assert.equal(recJson.data.mismatchCount, 0);
    assert.ok(recJson.data.trainersChecked > 0);

    // CSV exports (summary, commissions, branches) with UTF-8 BOM
    for (const exportType of ['summary', 'commissions', 'branches'] as const) {
      const csvRes = await fetch(`${baseUrl}/hq/payroll/export?type=${exportType}`, {
        headers: hqHeaders,
      });
      assert.equal(csvRes.status, 200);
      assert.match(csvRes.headers.get('content-type') ?? '', /text\/csv/i);
      assert.match(csvRes.headers.get('content-disposition') ?? '', /attachment;/i);
      const text = await csvRes.text();
      assert.ok(text.length > 10, `CSV ${exportType} should not be empty`);
    }
  });
});
