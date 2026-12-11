import { randomUUID } from 'node:crypto';
import { dbPool, withTransaction } from '../../config/database.js';
import { ROLES, type UserRole } from '../../types/roles.js';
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
    actorRole?: UserRole,
    actorBranchId?: string,
  ) {
    const { fromBranchId, toBranchId, items } = input;
    if (!fromBranchId || !toBranchId || fromBranchId === toBranchId) {
      throw new AppError(400, 'INVALID_TRANSFER_BRANCHES', 'Chi nhánh xuất và chi nhánh nhận phải khác nhau');
    }
    if (
      actorRole &&
      actorRole !== ROLES.HEADQUARTERS &&
      actorBranchId &&
      fromBranchId !== actorBranchId &&
      toBranchId !== actorBranchId
    ) {
      throw new AppError(403, 'TRANSFER_ACCESS_DENIED', 'Bạn chỉ được tạo phiếu chuyển kho liên quan đến chi nhánh của mình');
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
        const { rows: stockRows } = await client.query<{ SoLuongTon: number }>(
          `SELECT SoLuongTon AS "SoLuongTon" FROM TON_KHO
           WHERE MaChiNhanh = $1 AND MaSanPham = $2`,
          [fromBranchId, item.productId],
        );
        if (!stockRows[0] || Number(stockRows[0].SoLuongTon) < item.quantity) {
          throw new AppError(400, 'INSUFFICIENT_STOCK', `Tồn kho chi nhánh xuất không đủ cho sản phẩm ${item.productId}`);
        }
      }

      const transferId = `TRF-${randomUUID().replace(/-/g, '').slice(0, 16)}`;
      await client.query(`CALL public.sp_tao_phieu_chuyen_kho($1, $2, $3, $4)`, [
        transferId,
        fromBranchId,
        toBranchId,
        actorId,
      ]);
      for (const item of [...items].sort((a, b) => a.productId.localeCompare(b.productId))) {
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

  async reviewTransferRequest(
    transferId: string,
    branchId: string,
    action: 'APPROVE' | 'REJECT',
    actorRole?: UserRole,
  ) {
    return withTransaction(async (client) => {
      const { rows: transferRows } = await client.query<{
        TrangThai: string;
        MaChiNhanhNhap: string;
        MaChiNhanhXuat: string;
      }>(
        'SELECT TrangThai AS "TrangThai", MaChiNhanhNhap AS "MaChiNhanhNhap", MaChiNhanhXuat AS "MaChiNhanhXuat" FROM PHIEU_CHUYEN_KHO WHERE MaPhieu = $1',
        [transferId],
      );
      const transfer = transferRows[0];
      if (!transfer) {
        throw new AppError(404, 'TRANSFER_NOT_FOUND', 'Không tìm thấy phiếu chuyển kho');
      }
      if (transfer.TrangThai !== 'Chờ duyệt' && transfer.TrangThai !== 'Đang chuyển') {
        throw new AppError(409, 'TRANSFER_ALREADY_REVIEWED', 'Phiếu chuyển kho đã được xử lý');
      }
      if (
        actorRole !== ROLES.HEADQUARTERS &&
        transfer.MaChiNhanhNhap !== branchId &&
        transfer.MaChiNhanhXuat !== branchId
      ) {
        throw new AppError(403, 'TRANSFER_ACCESS_DENIED', 'Bạn không có quyền duyệt phiếu này');
      }

      if (action === 'REJECT') {
        await client.query(`CALL public.sp_huy_phieu_chuyen_kho($1, $2)`, [
          transferId,
          transfer.TrangThai === 'Đang chuyển',
        ]);
        return { transferId, status: 'Hủy' };
      }

      if (transfer.TrangThai === 'Chờ duyệt') {
        await client.query(`CALL public.sp_xuat_phieu_chuyen_kho($1)`, [transferId]);
      }
      await client.query(`CALL public.sp_nhan_phieu_chuyen_kho($1)`, [transferId]);
      return { transferId, status: 'Hoàn thành' };
    });
  },
};
