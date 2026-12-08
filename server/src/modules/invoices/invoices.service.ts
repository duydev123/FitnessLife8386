import { dbPool, withTransaction } from '../../config/database.js';
import { AppError } from '../../utils/appError.js';

export interface InvoiceListFilters {
  status?: string | undefined;
  search?: string | undefined;
  channel?: string | undefined;
  paymentMethod?: string | undefined;
  dateFrom?: string | undefined;
  dateTo?: string | undefined;
}

export const invoicesService = {
  async listBranchInvoices(branchId: string, filters: InvoiceListFilters = {}) {
    if (!branchId) {
      throw new AppError(400, 'BRANCH_REQUIRED', 'Thiếu branchId');
    }

    const params: unknown[] = [branchId];
    let sql = `SELECT hd.MaHoaDon AS "invoiceId", hd.MaChiNhanh AS "branchId",
                      hd.MaHoiVien AS "memberId", hv.HoTen AS "memberName", hv.SDT AS "memberPhone",
                      hd.MaNhanVien AS "staffId", nv.HoTen AS "staffName",
                      hd.KenhLap AS channel, hd.HinhThucThanhToan AS "paymentMethod",
                      hd.TongTien AS subtotal, hd.GiamGia AS discount, hd.ThanhTien AS total,
                      hd.TrangThai AS status, hd.NgayLap AS "createdAt",
                      hd.NgayHuy AS "cancelledAt", hd.LyDoHuy AS "cancellationReason"
               FROM HOA_DON hd
               JOIN HOI_VIEN hv ON hv.MaHoiVien = hd.MaHoiVien
               LEFT JOIN NHAN_VIEN nv ON nv.MaNhanVien = hd.MaNhanVien
               WHERE hd.MaChiNhanh = $1`;

    if (filters.status) {
      params.push(filters.status);
      sql += ` AND hd.TrangThai = $${params.length}`;
    }
    if (filters.search) {
      params.push(`%${filters.search}%`);
      sql += ` AND (hd.MaHoaDon ILIKE $${params.length}
                    OR hd.MaHoiVien ILIKE $${params.length}
                    OR hv.HoTen ILIKE $${params.length}
                    OR hv.SDT ILIKE $${params.length})`;
    }
    if (filters.channel) {
      params.push(filters.channel);
      sql += ` AND hd.KenhLap = $${params.length}`;
    }
    if (filters.paymentMethod) {
      params.push(filters.paymentMethod);
      sql += ` AND hd.HinhThucThanhToan = $${params.length}`;
    }
    if (filters.dateFrom) {
      params.push(filters.dateFrom);
      sql += ` AND hd.NgayLap >= $${params.length}::date`;
    }
    if (filters.dateTo) {
      params.push(filters.dateTo);
      sql += ` AND hd.NgayLap < ($${params.length}::date + INTERVAL '1 day')`;
    }
    sql += ' ORDER BY hd.NgayLap DESC';

    const { rows } = await dbPool.query(sql, params);
    return rows;
  },

  async getBranchInvoice(invoiceId: string, branchId: string) {
    if (!branchId) {
      throw new AppError(400, 'BRANCH_REQUIRED', 'Thiếu branchId');
    }

    const { rows } = await dbPool.query(
      `SELECT hd.MaHoaDon AS "invoiceId", hd.MaChiNhanh AS "branchId",
              cn.TenChiNhanh AS "branchName", hd.MaHoiVien AS "memberId",
              hv.HoTen AS "memberName", hv.SDT AS "memberPhone", hv.Email AS "memberEmail",
              hd.MaNhanVien AS "staffId", nv.HoTen AS "staffName",
              hd.KenhLap AS channel, hd.HinhThucThanhToan AS "paymentMethod",
              hd.TongTien AS subtotal, hd.GiamGia AS discount, hd.ThanhTien AS total,
              hd.TrangThai AS status, hd.NgayLap AS "createdAt",
              hd.NgayHuy AS "cancelledAt", hd.LyDoHuy AS "cancellationReason"
       FROM HOA_DON hd
       JOIN CHI_NHANH cn ON cn.MaChiNhanh = hd.MaChiNhanh
       JOIN HOI_VIEN hv ON hv.MaHoiVien = hd.MaHoiVien
       LEFT JOIN NHAN_VIEN nv ON nv.MaNhanVien = hd.MaNhanVien
       WHERE hd.MaHoaDon = $1 AND hd.MaChiNhanh = $2`,
      [invoiceId, branchId],
    );
    if (!rows[0]) {
      throw new AppError(404, 'INVOICE_NOT_FOUND', 'Không tìm thấy hóa đơn tại chi nhánh này');
    }

    const { rows: items } = await dbPool.query(
      `SELECT 'product' AS type, sp.MaSanPham AS "itemId", sp.TenSanPham AS name,
              csp.SoLuong AS quantity, csp.DonGia AS "unitPrice", csp.ThanhTien AS total
       FROM CHI_TIET_SAN_PHAM csp
       JOIN SAN_PHAM sp ON sp.MaSanPham = csp.MaSanPham
       WHERE csp.MaHoaDon = $1
       UNION ALL
       SELECT 'service' AS type, gdv.MaGoi AS "itemId", gdv.TenGoi AS name,
              cds.SoLuong AS quantity, cds.DonGia AS "unitPrice", cds.ThanhTien AS total
       FROM CHI_TIET_DICH_VU cds
       JOIN GOI_DICH_VU gdv ON gdv.MaGoi = cds.MaGoi
       WHERE cds.MaHoaDon = $1`,
      [invoiceId],
    );
    return { ...rows[0], items };
  },

  async cancelInvoice(invoiceId: string, branchId: string, reason: string) {
    if (!reason.trim()) {
      throw new AppError(400, 'REASON_REQUIRED', 'Vui lòng nhập lý do hủy hóa đơn');
    }

    return withTransaction(async (client) => {
      const { rows } = await client.query(
        `SELECT * FROM HOA_DON
         WHERE MaHoaDon = $1 AND MaChiNhanh = $2
         FOR UPDATE`,
        [invoiceId, branchId],
      );
      const invoice = rows[0] as
        | { TrangThai: string; ThanhTien: number | string }
        | undefined;
      if (!invoice) {
        throw new AppError(404, 'INVOICE_NOT_FOUND', 'Không tìm thấy hóa đơn tại chi nhánh này');
      }
      if (invoice.TrangThai === 'Đã hủy') {
        throw new AppError(409, 'INVOICE_ALREADY_CANCELLED', 'Hóa đơn đã được hủy trước đó');
      }

      await client.query(
        `UPDATE HOA_DON
         SET TrangThai = 'Đã hủy', LyDoHuy = $1, NgayHuy = CURRENT_TIMESTAMP
         WHERE MaHoaDon = $2`,
        [reason.trim(), invoiceId],
      );

      let restoredItemsCount = 0;
      let revokedAnnualSpend = 0;
      let revokedPoints = 0;
      if (invoice.TrangThai === 'Đã thanh toán') {
        const { rows: productItems } = await client.query<{ MaSanPham: string; SoLuong: number }>(
          `SELECT MaSanPham, SoLuong
           FROM CHI_TIET_SAN_PHAM
           WHERE MaHoaDon = $1`,
          [invoiceId],
        );
        for (const item of productItems) {
          await client.query(
            `INSERT INTO TON_KHO (MaSanPham, MaChiNhanh, SoLuongTon)
             VALUES ($1, $2, $3)
             ON CONFLICT (MaSanPham, MaChiNhanh)
             DO UPDATE SET SoLuongTon = TON_KHO.SoLuongTon + EXCLUDED.SoLuongTon`,
            [item.MaSanPham, branchId, item.SoLuong],
          );
        }
        restoredItemsCount = productItems.length;
        revokedAnnualSpend = Number(invoice.ThanhTien);
        revokedPoints = Math.floor(revokedAnnualSpend / 100000);
      }

      return {
        invoiceId,
        status: 'Đã hủy',
        revokedPoints,
        revokedAnnualSpend,
        restoredItemsCount,
      };
    });
  },
};
