import { randomUUID } from 'node:crypto';
import { dbPool, withTransaction } from '../../config/database.js';
import { AppError } from '../../utils/appError.js';

export const inventoryService = {
  async listBranches() {
    const { rows } = await dbPool.query(
      `SELECT MaChiNhanh AS "branchId", TenChiNhanh AS "branchName",
              DiaChi AS address
       FROM CHI_NHANH
       WHERE TrangThai = 'Đang hoạt động'
       ORDER BY TenChiNhanh ASC`,
    );
    return rows;
  },

  async getBranchStock(branchId: string) {
    if (!branchId) {
      throw new AppError(400, 'BRANCH_REQUIRED', 'Thiếu branchId');
    }

    const { rows } = await dbPool.query(
      `SELECT tk.MaChiNhanh AS "branchId", tk.MaSanPham AS "productId",
              sp.TenSanPham AS "productName", sp.LoaiSanPham AS "productType",
              sp.DonGiaNiemYet AS "unitPrice", tk.SoLuongTon AS "quantity",
              tk.NguongCanhBao AS "warningThreshold",
              CASE
                WHEN tk.SoLuongTon = 0 THEN 'Hết hàng'
                WHEN tk.SoLuongTon <= tk.NguongCanhBao THEN 'Sắp hết hàng'
                ELSE 'Bình thường'
              END AS status
       FROM TON_KHO tk
       JOIN SAN_PHAM sp ON sp.MaSanPham = tk.MaSanPham
       WHERE tk.MaChiNhanh = $1
       ORDER BY sp.TenSanPham ASC`,
      [branchId],
    );
    return rows;
  },

  async listTransfers(branchId: string) {
    if (!branchId) {
      throw new AppError(400, 'BRANCH_REQUIRED', 'Thiếu branchId');
    }

    const { rows } = await dbPool.query(
      `SELECT pc.MaPhieu AS "transferId", pc.MaChiNhanhXuat AS "fromBranchId",
              cnx.TenChiNhanh AS "fromBranchName", pc.MaChiNhanhNhap AS "toBranchId",
              cnn.TenChiNhanh AS "toBranchName", pc.NgayDieuChuyen AS "createdAt",
              pc.TrangThai AS status, nv.HoTen AS "requestedBy",
              COALESCE(
                json_agg(
                  json_build_object(
                    'productId', sp.MaSanPham,
                    'productName', sp.TenSanPham,
                    'quantity', ct.SoLuong
                  ) ORDER BY sp.TenSanPham
                ) FILTER (WHERE ct.MaSanPham IS NOT NULL),
                '[]'::json
              ) AS items
       FROM PHIEU_CHUYEN_KHO pc
       JOIN CHI_NHANH cnx ON cnx.MaChiNhanh = pc.MaChiNhanhXuat
       JOIN CHI_NHANH cnn ON cnn.MaChiNhanh = pc.MaChiNhanhNhap
       JOIN NHAN_VIEN nv ON nv.MaNhanVien = pc.MaNhanVien
       LEFT JOIN CHI_TIET_PHIEU_CHUYEN_KHO ct ON ct.MaPhieu = pc.MaPhieu
       LEFT JOIN SAN_PHAM sp ON sp.MaSanPham = ct.MaSanPham
       WHERE pc.MaChiNhanhXuat = $1 OR pc.MaChiNhanhNhap = $1
       GROUP BY pc.MaPhieu, cnx.TenChiNhanh, cnn.TenChiNhanh, nv.HoTen
       ORDER BY pc.NgayDieuChuyen DESC
       LIMIT 100`,
      [branchId],
    );
    return rows;
  },

  async createTransferRequest(
    input: {
      fromBranchId: string;
      toBranchId: string;
      items: Array<{ productId: string; quantity: number }>;
    },
    actorId: string,
  ) {
    const { fromBranchId, toBranchId, items } = input;
    if (!fromBranchId || !toBranchId || fromBranchId === toBranchId) {
      throw new AppError(400, 'INVALID_TRANSFER_BRANCHES', 'Chi nhánh xuất và chi nhánh nhận phải khác nhau');
    }
    if (items.length === 0) {
      throw new AppError(400, 'TRANSFER_EMPTY', 'Phiếu chuyển kho phải có ít nhất một sản phẩm');
    }
    if (new Set(items.map((item) => item.productId)).size !== items.length) {
      throw new AppError(400, 'DUPLICATE_TRANSFER_PRODUCT', 'Không thể thêm trùng sản phẩm vào một phiếu');
    }
    if (items.some((item) => !Number.isInteger(item.quantity) || item.quantity <= 0)) {
      throw new AppError(400, 'INVALID_TRANSFER_QUANTITY', 'Số lượng chuyển phải là số nguyên lớn hơn 0');
    }

    return withTransaction(async (client) => {
      for (const item of [...items].sort((a, b) => a.productId.localeCompare(b.productId))) {
        const { rows: stockRows } = await client.query(
          `SELECT SoLuongTon FROM TON_KHO
           WHERE MaChiNhanh = $1 AND MaSanPham = $2
           FOR UPDATE`,
          [fromBranchId, item.productId],
        );
        if (!stockRows[0] || Number(stockRows[0].SoLuongTon) < item.quantity) {
          throw new AppError(400, 'INSUFFICIENT_STOCK', `Tồn kho chi nhánh xuất không đủ cho sản phẩm ${item.productId}`);
        }
      }

      const transferId = `TRF-${randomUUID().replace(/-/g, '').slice(0, 16)}`;
      await client.query(
        `INSERT INTO PHIEU_CHUYEN_KHO
          (MaPhieu, MaChiNhanhXuat, MaChiNhanhNhap, MaNhanVien)
         VALUES ($1, $2, $3, $4)`,
        [transferId, fromBranchId, toBranchId, actorId],
      );
      for (const item of items) {
        const detailId = `CT-${randomUUID().replace(/-/g, '').slice(0, 17)}`;
        await client.query(
          `INSERT INTO CHI_TIET_PHIEU_CHUYEN_KHO
            (MaChiTietPhieu, MaPhieu, MaSanPham, SoLuong)
           VALUES ($1, $2, $3, $4)`,
          [detailId, transferId, item.productId, item.quantity],
        );
      }

      return { transferId, status: 'Chờ duyệt', itemCount: items.length };
    });
  },

  async reviewTransferRequest(transferId: string, branchId: string, action: 'APPROVE' | 'REJECT') {
    return withTransaction(async (client) => {
      const { rows: transferRows } = await client.query(
        'SELECT * FROM PHIEU_CHUYEN_KHO WHERE MaPhieu = $1 FOR UPDATE',
        [transferId],
      );
      const transfer = transferRows[0] as
        | { TrangThai: string; MaChiNhanhNhap: string; MaChiNhanhXuat: string }
        | undefined;
      if (!transfer) {
        throw new AppError(404, 'TRANSFER_NOT_FOUND', 'Không tìm thấy phiếu chuyển kho');
      }
      if (transfer.TrangThai !== 'Chờ duyệt') {
        throw new AppError(409, 'TRANSFER_ALREADY_REVIEWED', 'Phiếu chuyển kho đã được xử lý');
      }
      if (transfer.MaChiNhanhNhap !== branchId && transfer.MaChiNhanhXuat !== branchId) {
        throw new AppError(403, 'TRANSFER_ACCESS_DENIED', 'Bạn không có quyền duyệt phiếu này');
      }

      if (action === 'REJECT') {
        await client.query(
          `UPDATE PHIEU_CHUYEN_KHO SET TrangThai = 'Hủy'
           WHERE MaPhieu = $1`,
          [transferId],
        );
        return { transferId, status: 'Hủy' };
      }

      const { rows: items } = await client.query(
        `SELECT MaSanPham, SoLuong
         FROM CHI_TIET_PHIEU_CHUYEN_KHO
         WHERE MaPhieu = $1`,
        [transferId],
      );
      if (items.length === 0) {
        throw new AppError(409, 'TRANSFER_EMPTY', 'Phiếu chuyển kho không có sản phẩm');
      }

      for (const item of items) {
        const { rows: sourceRows } = await client.query(
          `SELECT SoLuongTon FROM TON_KHO
           WHERE MaChiNhanh = $1 AND MaSanPham = $2
           FOR UPDATE`,
          [transfer.MaChiNhanhXuat, item.MaSanPham],
        );
        if (!sourceRows[0] || Number(sourceRows[0].SoLuongTon) < Number(item.SoLuong)) {
          throw new AppError(400, 'INSUFFICIENT_STOCK', 'Tồn kho chi nhánh xuất không đủ để duyệt phiếu');
        }

        await client.query(
          `UPDATE TON_KHO
           SET SoLuongTon = SoLuongTon - $1
           WHERE MaChiNhanh = $2 AND MaSanPham = $3`,
          [item.SoLuong, transfer.MaChiNhanhXuat, item.MaSanPham],
        );
        await client.query(
          `INSERT INTO TON_KHO (MaSanPham, MaChiNhanh, SoLuongTon)
           VALUES ($1, $2, $3)
           ON CONFLICT (MaSanPham, MaChiNhanh)
           DO UPDATE SET SoLuongTon = TON_KHO.SoLuongTon + EXCLUDED.SoLuongTon`,
          [item.MaSanPham, transfer.MaChiNhanhNhap, item.SoLuong],
        );
      }

      await client.query(
        `UPDATE PHIEU_CHUYEN_KHO SET TrangThai = 'Hoàn thành'
         WHERE MaPhieu = $1`,
        [transferId],
      );
      return { transferId, status: 'Hoàn thành' };
    });
  },
};
