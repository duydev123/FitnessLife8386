import { dbPool, withTransaction } from '../../config/database.js';
import type {
  BranchStockItemDto,
  InventorySummaryDto,
  StockStatus,
  StockTransferDto,
  TransferLineItemDto,
  TransferStatus,
} from './inventory.types.js';

export const inventoryRepository = {
  async getSummary(branchId: string): Promise<InventorySummaryDto | null> {
    const branchRes = await dbPool.query<{ branchId: string; branchName: string }>(
      `SELECT MaChiNhanh AS "branchId", TenChiNhanh AS "branchName" FROM CHI_NHANH WHERE MaChiNhanh = $1`,
      [branchId],
    );
    const branch = branchRes.rows[0];
    if (!branch) return null;

    const [stockStats, transferStats, allBranches] = await Promise.all([
      dbPool.query<{ skuCount: string; totalStock: string; lowStock: string }>(
        `
        SELECT
          COUNT(*)::text AS "skuCount",
          COALESCE(SUM(SoLuongTon), 0)::text AS "totalStock",
          COUNT(*) FILTER (WHERE TrangThaiTonKho = 'Sắp hết hàng')::text AS "lowStock"
        FROM public.v_ton_kho_chi_nhanh
        WHERE MaChiNhanh = $1
        `,
        [branchId],
      ),
      dbPool.query<{ pendingCount: string; totalCount: string }>(
        `
        SELECT
          COUNT(*) FILTER (WHERE TrangThai = 'Chờ duyệt')::text AS "pendingCount",
          COUNT(*)::text AS "totalCount"
        FROM public.PHIEU_CHUYEN_KHO
        WHERE MaChiNhanhXuat = $1 OR MaChiNhanhNhap = $1
        `,
        [branchId],
      ),
      dbPool.query<{ branchId: string; branchName: string }>(
        `
        SELECT MaChiNhanh AS "branchId", TenChiNhanh AS "branchName"
        FROM public.CHI_NHANH
        WHERE TrangThai = 'Đang hoạt động'
        ORDER BY MaChiNhanh ASC
        `,
      ),
    ]);

    const s = stockStats.rows[0];
    const t = transferStats.rows[0];

    return {
      branchId: branch.branchId,
      branchName: branch.branchName,
      skuCount: Number(s?.skuCount ?? 0),
      totalStockUnits: Number(s?.totalStock ?? 0),
      lowStockCount: Number(s?.lowStock ?? 0),
      pendingTransfersCount: Number(t?.pendingCount ?? 0),
      totalTransfersCount: Number(t?.totalCount ?? 0),
      branches: allBranches.rows,
    };
  },

  async listStock(params: {
    branchId: string;
    search?: string | undefined;
    status: string;
    sort: string;
    page: number;
    pageSize: number;
  }): Promise<{ items: BranchStockItemDto[]; total: number }> {
    const conditions: string[] = ['MaChiNhanh = $1'];
    const values: unknown[] = [params.branchId];

    if (params.status !== 'all') {
      values.push(params.status);
      conditions.push(`TrangThaiTonKho = $${values.length}`);
    }
    if (params.search && params.search.trim().length > 0) {
      values.push(`%${params.search.trim()}%`);
      const idx = values.length;
      conditions.push(`(MaSanPham ILIKE $${idx} OR TenSanPham ILIKE $${idx})`);
    }

    const whereClause = conditions.join(' AND ');

    let orderBy = 'MaSanPham ASC';
    if (params.sort === 'stock_asc') orderBy = 'SoLuongTon ASC, MaSanPham ASC';
    else if (params.sort === 'stock_desc') orderBy = 'SoLuongTon DESC, MaSanPham ASC';
    else if (params.sort === 'price_asc') orderBy = 'DonGiaNiemYet ASC, MaSanPham ASC';
    else if (params.sort === 'price_desc') orderBy = 'DonGiaNiemYet DESC, MaSanPham ASC';

    const countRes = await dbPool.query<{ total: string }>(
      `SELECT COUNT(*)::text AS total FROM public.v_ton_kho_chi_nhanh WHERE ${whereClause}`,
      values,
    );
    const total = Number(countRes.rows[0]?.total ?? 0);

    const offset = (params.page - 1) * params.pageSize;
    const dataValues = [...values, params.pageSize, offset];
    const limitIdx = dataValues.length - 1;
    const offsetIdx = dataValues.length;

    const dataRes = await dbPool.query<{
      branchId: string;
      productId: string;
      productName: string;
      productType: string;
      unitPrice: string;
      stockQty: number;
      warningThreshold: number;
      status: StockStatus;
    }>(
      `
      SELECT
        MaChiNhanh AS "branchId",
        MaSanPham AS "productId",
        TenSanPham AS "productName",
        LoaiSanPham AS "productType",
        DonGiaNiemYet::text AS "unitPrice",
        SoLuongTon AS "stockQty",
        NguongCanhBao AS "warningThreshold",
        TrangThaiTonKho AS "status"
      FROM public.v_ton_kho_chi_nhanh
      WHERE ${whereClause}
      ORDER BY ${orderBy}
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
      `,
      dataValues,
    );

    return {
      total,
      items: dataRes.rows.map((r) => ({
        branchId: r.branchId,
        productId: r.productId,
        productName: r.productName,
        productType: r.productType,
        unitPrice: Number(r.unitPrice),
        stockQty: r.stockQty,
        warningThreshold: r.warningThreshold,
        status: r.status,
      })),
    };
  },

  async updateWarningThreshold(
    branchId: string,
    productId: string,
    warningThreshold: number,
  ): Promise<void> {
    await dbPool.query(`CALL public.sp_cap_nhat_nguong_canh_bao_ton_kho($1, $2, $3)`, [
      branchId,
      productId,
      warningThreshold,
    ]);
  },

  async listTransfers(params: {
    branchId: string;
    status: string;
    page: number;
    pageSize: number;
  }): Promise<{ items: StockTransferDto[]; total: number }> {
    const conditions: string[] = ['(p.MaChiNhanhXuat = $1 OR p.MaChiNhanhNhap = $1)'];
    const values: unknown[] = [params.branchId];

    if (params.status !== 'all') {
      values.push(params.status);
      conditions.push(`p.TrangThai = $${values.length}`);
    }

    const whereClause = conditions.join(' AND ');

    const countRes = await dbPool.query<{ total: string }>(
      `SELECT COUNT(*)::text AS total FROM public.PHIEU_CHUYEN_KHO p WHERE ${whereClause}`,
      values,
    );
    const total = Number(countRes.rows[0]?.total ?? 0);

    const offset = (params.page - 1) * params.pageSize;
    const dataValues = [...values, params.pageSize, offset];
    const limitIdx = dataValues.length - 1;
    const offsetIdx = dataValues.length;

    const headerRes = await dbPool.query<{
      transferId: string;
      fromBranchId: string;
      fromBranchName: string;
      toBranchId: string;
      toBranchName: string;
      staffId: string;
      staffName: string;
      createdAt: Date;
      status: TransferStatus;
    }>(
      `
      SELECT
        p.MaPhieu AS "transferId",
        p.MaChiNhanhXuat AS "fromBranchId",
        cnx.TenChiNhanh AS "fromBranchName",
        p.MaChiNhanhNhap AS "toBranchId",
        cnn.TenChiNhanh AS "toBranchName",
        p.MaNhanVien AS "staffId",
        nv.HoTen AS "staffName",
        p.NgayDieuChuyen AS "createdAt",
        p.TrangThai AS "status"
      FROM public.PHIEU_CHUYEN_KHO p
      JOIN public.CHI_NHANH cnx ON cnx.MaChiNhanh = p.MaChiNhanhXuat
      JOIN public.CHI_NHANH cnn ON cnn.MaChiNhanh = p.MaChiNhanhNhap
      JOIN public.NHAN_VIEN nv ON nv.MaNhanVien = p.MaNhanVien
      WHERE ${whereClause}
      ORDER BY p.NgayDieuChuyen DESC, p.MaPhieu DESC
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
      `,
      dataValues,
    );

    const transferIds = headerRes.rows.map((r) => r.transferId);
    const itemsByTransfer = new Map<string, TransferLineItemDto[]>();

    if (transferIds.length > 0) {
      const linesRes = await dbPool.query<{
        transferId: string;
        detailId: string;
        productId: string;
        productName: string;
        quantity: number;
      }>(
        `
        SELECT
          ct.MaPhieu AS "transferId",
          ct.MaChiTietPhieu AS "detailId",
          ct.MaSanPham AS "productId",
          sp.TenSanPham AS "productName",
          ct.SoLuong AS "quantity"
        FROM public.CHI_TIET_PHIEU_CHUYEN_KHO ct
        JOIN public.SAN_PHAM sp ON sp.MaSanPham = ct.MaSanPham
        WHERE ct.MaPhieu = ANY($1::varchar[])
        ORDER BY ct.MaSanPham ASC
        `,
        [transferIds],
      );

      for (const line of linesRes.rows) {
        const list = itemsByTransfer.get(line.transferId) ?? [];
        list.push({
          detailId: line.detailId,
          productId: line.productId,
          productName: line.productName,
          quantity: line.quantity,
        });
        itemsByTransfer.set(line.transferId, list);
      }
    }

    return {
      total,
      items: headerRes.rows.map((r) => {
        const lines = itemsByTransfer.get(r.transferId) ?? [];
        const totalQuantity = lines.reduce((sum, item) => sum + item.quantity, 0);
        return {
          transferId: r.transferId,
          fromBranchId: r.fromBranchId,
          fromBranchName: r.fromBranchName,
          toBranchId: r.toBranchId,
          toBranchName: r.toBranchName,
          staffId: r.staffId,
          staffName: r.staffName,
          createdAt: r.createdAt.toISOString(),
          status: r.status,
          direction: r.fromBranchId === params.branchId ? 'outgoing' : 'incoming',
          items: lines,
          totalQuantity,
        };
      }),
    };
  },

  async findTransferById(transferId: string): Promise<{
    transferId: string;
    fromBranchId: string;
    toBranchId: string;
    status: TransferStatus;
  } | null> {
    const res = await dbPool.query<{
      transferId: string;
      fromBranchId: string;
      toBranchId: string;
      status: TransferStatus;
    }>(
      `
      SELECT
        MaPhieu AS "transferId",
        MaChiNhanhXuat AS "fromBranchId",
        MaChiNhanhNhap AS "toBranchId",
        TrangThai AS "status"
      FROM public.PHIEU_CHUYEN_KHO
      WHERE MaPhieu = $1
      `,
      [transferId],
    );
    return res.rows[0] ?? null;
  },

  async createTransfer(params: {
    transferId: string;
    fromBranchId: string;
    toBranchId: string;
    staffId: string;
    items: Array<{ detailId: string; productId: string; quantity: number }>;
  }): Promise<void> {
    await withTransaction(async (client) => {
      await client.query(`CALL public.sp_tao_phieu_chuyen_kho($1, $2, $3, $4)`, [
        params.transferId,
        params.fromBranchId,
        params.toBranchId,
        params.staffId,
      ]);

      for (const item of params.items) {
        await client.query(
          `
          INSERT INTO public.CHI_TIET_PHIEU_CHUYEN_KHO (MaChiTietPhieu, MaPhieu, MaSanPham, SoLuong)
          VALUES ($1, $2, $3, $4)
          `,
          [item.detailId, params.transferId, item.productId, item.quantity],
        );
      }
    });
  },

  async dispatchTransfer(transferId: string): Promise<void> {
    await dbPool.query(`CALL public.sp_xuat_phieu_chuyen_kho($1)`, [transferId]);
  },

  async receiveTransfer(transferId: string): Promise<void> {
    await dbPool.query(`CALL public.sp_nhan_phieu_chuyen_kho($1)`, [transferId]);
  },

  async cancelTransfer(transferId: string, returnedToSource: boolean): Promise<void> {
    await dbPool.query(`CALL public.sp_huy_phieu_chuyen_kho($1, $2)`, [
      transferId,
      returnedToSource,
    ]);
  },
};
