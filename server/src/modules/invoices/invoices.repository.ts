import { dbPool } from '../../config/database.js';
import type {
  InvoiceChannel,
  InvoiceDetailDto,
  InvoiceListItemDto,
  InvoiceProductItemDto,
  InvoiceServiceItemDto,
  InvoiceStatus,
  InvoiceSummaryKpisDto,
  PaymentMethod,
} from './invoices.types.js';

export const invoicesRepository = {
  async getBranchName(branchId: string): Promise<string | null> {
    const res = await dbPool.query<{ name: string }>(
      `SELECT TenChiNhanh AS name FROM CHI_NHANH WHERE MaChiNhanh = $1`,
      [branchId],
    );
    return res.rows[0]?.name ?? null;
  },

  async getKpis(branchId: string, fromDate: string, toDate: string): Promise<InvoiceSummaryKpisDto> {
    const res = await dbPool.query<{
      total: string;
      paid: string;
      unpaid: string;
      cancelled: string;
    }>(
      `
      SELECT
        COUNT(*)::text AS total,
        COUNT(*) FILTER (WHERE TrangThai = 'Đã thanh toán')::text AS paid,
        COUNT(*) FILTER (WHERE TrangThai = 'Chưa thanh toán')::text AS unpaid,
        COUNT(*) FILTER (WHERE TrangThai = 'Đã hủy')::text AS cancelled
      FROM HOA_DON
      WHERE MaChiNhanh = $1
        AND NgayLap >= $2::date
        AND NgayLap < ($3::date + INTERVAL '1 day')
      `,
      [branchId, fromDate, toDate],
    );
    const row = res.rows[0];
    return {
      total: Number(row?.total ?? 0),
      paid: Number(row?.paid ?? 0),
      unpaid: Number(row?.unpaid ?? 0),
      cancelled: Number(row?.cancelled ?? 0),
    };
  },

  async listInvoices(params: {
    branchId: string;
    fromDate: string;
    toDate: string;
    search?: string | undefined;
    status: string;
    channel: string;
    paymentMethod: string;
    page: number;
    pageSize: number;
  }): Promise<{ items: InvoiceListItemDto[]; total: number }> {
    const conditions: string[] = [
      'hd.MaChiNhanh = $1',
      'hd.NgayLap >= $2::date',
      "hd.NgayLap < ($3::date + INTERVAL '1 day')",
    ];
    const values: unknown[] = [params.branchId, params.fromDate, params.toDate];

    if (params.status !== 'all') {
      values.push(params.status);
      conditions.push(`hd.TrangThai = $${values.length}`);
    }
    if (params.channel !== 'all') {
      values.push(params.channel);
      conditions.push(`hd.KenhLap = $${values.length}`);
    }
    if (params.paymentMethod !== 'all') {
      values.push(params.paymentMethod);
      conditions.push(`hd.HinhThucThanhToan = $${values.length}`);
    }
    if (params.search && params.search.trim().length > 0) {
      values.push(`%${params.search.trim()}%`);
      const idx = values.length;
      conditions.push(
        `(hd.MaHoaDon ILIKE $${idx} OR hd.MaHoiVien ILIKE $${idx} OR hv.HoTen ILIKE $${idx} OR hv.SDT ILIKE $${idx})`,
      );
    }

    const whereClause = conditions.join(' AND ');

    const countRes = await dbPool.query<{ total: string }>(
      `
      SELECT COUNT(*)::text AS total
      FROM HOA_DON hd
      JOIN HOI_VIEN hv ON hv.MaHoiVien = hd.MaHoiVien
      WHERE ${whereClause}
      `,
      values,
    );
    const total = Number(countRes.rows[0]?.total ?? 0);

    const offset = (params.page - 1) * params.pageSize;
    const dataValues = [...values, params.pageSize, offset];
    const limitIdx = dataValues.length - 1;
    const offsetIdx = dataValues.length;

    const dataRes = await dbPool.query<{
      invoiceId: string;
      branchId: string;
      memberId: string;
      memberName: string;
      memberPhone: string;
      memberTier: string;
      staffId: string | null;
      staffName: string | null;
      createdAt: Date;
      grossAmount: string;
      discountAmount: string;
      finalAmount: string;
      channel: InvoiceChannel;
      paymentMethod: PaymentMethod;
      status: InvoiceStatus;
      cancelledAt: Date | null;
      cancelReason: string | null;
    }>(
      `
      SELECT
        hd.MaHoaDon AS "invoiceId",
        hd.MaChiNhanh AS "branchId",
        hd.MaHoiVien AS "memberId",
        hv.HoTen AS "memberName",
        hv.SDT AS "memberPhone",
        COALESCE(hhv.TenHang, 'Chưa xếp hạng') AS "memberTier",
        hd.MaNhanVien AS "staffId",
        nv.HoTen AS "staffName",
        hd.NgayLap AS "createdAt",
        hd.TongTien::text AS "grossAmount",
        hd.GiamGia::text AS "discountAmount",
        hd.ThanhTien::text AS "finalAmount",
        hd.KenhLap AS "channel",
        hd.HinhThucThanhToan AS "paymentMethod",
        hd.TrangThai AS "status",
        hd.NgayHuy AS "cancelledAt",
        hd.LyDoHuy AS "cancelReason"
      FROM HOA_DON hd
      JOIN HOI_VIEN hv ON hv.MaHoiVien = hd.MaHoiVien
      LEFT JOIN HANG_HOI_VIEN hhv ON hhv.MaHang = hv.MaHang
      LEFT JOIN NHAN_VIEN nv ON nv.MaNhanVien = hd.MaNhanVien
      WHERE ${whereClause}
      ORDER BY hd.NgayLap DESC, hd.MaHoaDon DESC
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
      `,
      dataValues,
    );

    return {
      total,
      items: dataRes.rows.map((r) => ({
        invoiceId: r.invoiceId,
        branchId: r.branchId,
        memberId: r.memberId,
        memberName: r.memberName,
        memberPhone: r.memberPhone,
        memberTier: r.memberTier,
        staffId: r.staffId,
        staffName: r.staffName,
        createdAt: r.createdAt.toISOString(),
        grossAmount: Number(r.grossAmount),
        discountAmount: Number(r.discountAmount),
        finalAmount: Number(r.finalAmount),
        channel: r.channel,
        paymentMethod: r.paymentMethod,
        status: r.status,
        cancelledAt: r.cancelledAt ? r.cancelledAt.toISOString() : null,
        cancelReason: r.cancelReason,
      })),
    };
  },

  async findInvoiceDetail(invoiceId: string): Promise<InvoiceDetailDto | null> {
    const headerRes = await dbPool.query<{
      invoiceId: string;
      branchId: string;
      branchName: string;
      memberId: string;
      memberName: string;
      memberPhone: string;
      memberTier: string;
      staffId: string | null;
      staffName: string | null;
      createdAt: Date;
      grossAmount: string;
      discountAmount: string;
      finalAmount: string;
      channel: InvoiceChannel;
      paymentMethod: PaymentMethod;
      status: InvoiceStatus;
      cancelledAt: Date | null;
      cancelReason: string | null;
    }>(
      `
      SELECT
        hd.MaHoaDon AS "invoiceId",
        hd.MaChiNhanh AS "branchId",
        cn.TenChiNhanh AS "branchName",
        hd.MaHoiVien AS "memberId",
        hv.HoTen AS "memberName",
        hv.SDT AS "memberPhone",
        COALESCE(hhv.TenHang, 'Chưa xếp hạng') AS "memberTier",
        hd.MaNhanVien AS "staffId",
        nv.HoTen AS "staffName",
        hd.NgayLap AS "createdAt",
        hd.TongTien::text AS "grossAmount",
        hd.GiamGia::text AS "discountAmount",
        hd.ThanhTien::text AS "finalAmount",
        hd.KenhLap AS "channel",
        hd.HinhThucThanhToan AS "paymentMethod",
        hd.TrangThai AS "status",
        hd.NgayHuy AS "cancelledAt",
        hd.LyDoHuy AS "cancelReason"
      FROM HOA_DON hd
      JOIN CHI_NHANH cn ON cn.MaChiNhanh = hd.MaChiNhanh
      JOIN HOI_VIEN hv ON hv.MaHoiVien = hd.MaHoiVien
      LEFT JOIN HANG_HOI_VIEN hhv ON hhv.MaHang = hv.MaHang
      LEFT JOIN NHAN_VIEN nv ON nv.MaNhanVien = hd.MaNhanVien
      WHERE hd.MaHoaDon = $1
      `,
      [invoiceId],
    );

    const h = headerRes.rows[0];
    if (!h) return null;

    const [svcRes, prodRes] = await Promise.all([
      dbPool.query<{
        packageId: string;
        packageName: string;
        category: string;
        quantity: number;
        unitPrice: string;
        lineTotal: string;
      }>(
        `
        SELECT
          ct.MaGoi AS "packageId",
          g.TenGoi AS "packageName",
          g.PhanLoaiDichVu AS "category",
          ct.SoLuong AS "quantity",
          ct.DonGia::text AS "unitPrice",
          ct.ThanhTien::text AS "lineTotal"
        FROM CHI_TIET_DICH_VU ct
        JOIN GOI_DICH_VU g ON g.MaGoi = ct.MaGoi
        WHERE ct.MaHoaDon = $1
        ORDER BY ct.MaGoi ASC
        `,
        [invoiceId],
      ),
      dbPool.query<{
        productId: string;
        productName: string;
        productType: string;
        quantity: number;
        unitPrice: string;
        lineTotal: string;
      }>(
        `
        SELECT
          ct.MaSanPham AS "productId",
          sp.TenSanPham AS "productName",
          sp.LoaiSanPham AS "productType",
          ct.SoLuong AS "quantity",
          ct.DonGia::text AS "unitPrice",
          ct.ThanhTien::text AS "lineTotal"
        FROM CHI_TIET_SAN_PHAM ct
        JOIN SAN_PHAM sp ON sp.MaSanPham = ct.MaSanPham
        WHERE ct.MaHoaDon = $1
        ORDER BY ct.MaSanPham ASC
        `,
        [invoiceId],
      ),
    ]);

    const serviceItems: InvoiceServiceItemDto[] = svcRes.rows.map((r) => ({
      packageId: r.packageId,
      packageName: r.packageName,
      category: r.category,
      quantity: r.quantity,
      unitPrice: Number(r.unitPrice),
      lineTotal: Number(r.lineTotal),
    }));

    const productItems: InvoiceProductItemDto[] = prodRes.rows.map((r) => ({
      productId: r.productId,
      productName: r.productName,
      productType: r.productType,
      quantity: r.quantity,
      unitPrice: Number(r.unitPrice),
      lineTotal: Number(r.lineTotal),
    }));

    return {
      invoiceId: h.invoiceId,
      branchId: h.branchId,
      branchName: h.branchName,
      memberId: h.memberId,
      memberName: h.memberName,
      memberPhone: h.memberPhone,
      memberTier: h.memberTier,
      staffId: h.staffId,
      staffName: h.staffName,
      createdAt: h.createdAt.toISOString(),
      grossAmount: Number(h.grossAmount),
      discountAmount: Number(h.discountAmount),
      finalAmount: Number(h.finalAmount),
      channel: h.channel,
      paymentMethod: h.paymentMethod,
      status: h.status,
      cancelledAt: h.cancelledAt ? h.cancelledAt.toISOString() : null,
      cancelReason: h.cancelReason,
      serviceItems,
      productItems,
    };
  },

  async payInvoice(invoiceId: string, paymentMethod?: PaymentMethod): Promise<void> {
    await dbPool.query(`CALL public.sp_thanh_toan_hoa_don($1, $2)`, [
      invoiceId,
      paymentMethod ?? null,
    ]);
  },

  async cancelInvoice(invoiceId: string, reason: string, restockProducts: boolean): Promise<void> {
    await dbPool.query(`CALL public.sp_huy_hoa_don($1, $2, $3)`, [
      invoiceId,
      reason,
      restockProducts,
    ]);
  },
};
