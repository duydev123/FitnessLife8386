import { dbPool } from '../../config/database.js';
import { AppError } from '../../utils/appError.js';

export const memberCareService = {
  async getBranchServices(branchId: string) {
    if (!branchId) {
      throw new AppError(400, 'BRANCH_REQUIRED', 'Thiếu branchId');
    }

    const { rows } = await dbPool.query(
      `SELECT gdv.MaGoi AS "serviceId", gdv.TenGoi AS "serviceName",
              gdv.PhanLoaiDichVu AS category, gdv.ThoiHanSuDung AS "durationDays",
              gdv.DonGiaNiemYet AS price, dvcn.TrangThai AS status,
              dvcn.NgayCapNhat AS "updatedAt"
       FROM DICH_VU_CHI_NHANH dvcn
       JOIN GOI_DICH_VU gdv ON gdv.MaGoi = dvcn.MaGoi
       WHERE dvcn.MaChiNhanh = $1
       ORDER BY gdv.PhanLoaiDichVu, gdv.TenGoi`,
      [branchId],
    );
    return rows;
  },

  async toggleBranchService(branchId: string, serviceId: string, isActive: boolean) {
    if (!branchId || !serviceId) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Thiếu branchId hoặc serviceId');
    }

    await dbPool.query(
      `CALL public.sp_cap_nhat_trang_thai_dich_vu_chi_nhanh(
         $1::varchar(10),
         $2::varchar(15),
         $3::varchar(20)
       )`,
      [branchId, serviceId, isActive ? 'Đang hoạt động' : 'Tạm ngừng'],
    );
    return { branchId, serviceId, isActive };
  },

  async getCareLists(branchId: string, expiringWithinDays = 30, inactiveDays = 14) {
    if (!branchId) {
      throw new AppError(400, 'BRANCH_REQUIRED', 'Thiếu branchId');
    }

    const { rows: expiringMembers } = await dbPool.query(
      `SELECT hv.MaHoiVien AS "MaHoiVien",
              hv.HoTen AS "HoTen",
              hv.SDT AS "SDT",
              hv.Email AS "Email",
              COALESCE(hh.TenHang, 'Chưa xếp hạng') AS "TenHang",
              gdv.TenGoi AS "TenGoi",
              dk.NgayKetThuc AS "NgayKetThuc"
       FROM DANG_KY_GOI dk
       JOIN HOA_DON hd ON hd.MaHoaDon = dk.MaHoaDon
       JOIN HOI_VIEN hv ON hv.MaHoiVien = dk.MaHoiVien
       LEFT JOIN HANG_HOI_VIEN hh ON hh.MaHang = hv.MaHang
       JOIN GOI_DICH_VU gdv ON gdv.MaGoi = dk.MaGoi
       WHERE hd.MaChiNhanh = $1
         AND dk.TrangThai = 'Đang hiệu lực'
         AND dk.NgayKetThuc BETWEEN CURRENT_DATE
                                AND (CURRENT_DATE + $2::integer * INTERVAL '1 day')
       ORDER BY dk.NgayKetThuc ASC
       LIMIT 200`,
      [branchId, expiringWithinDays],
    );

    const { rows: inactiveMembers } = await dbPool.query(
      `SELECT hv.MaHoiVien AS "MaHoiVien",
              hv.HoTen AS "HoTen",
              hv.SDT AS "SDT",
              hv.Email AS "Email",
              COALESCE(hh.TenHang, 'Chưa xếp hạng') AS "TenHang",
              active_package."TenGoi" AS "TenGoi",
              active_package."NgayKetThuc" AS "NgayKetThuc",
              MAX(ci.ThoiGianVao) AS "LanCuoiCheckIn"
       FROM HOI_VIEN hv
       LEFT JOIN HANG_HOI_VIEN hh ON hh.MaHang = hv.MaHang
       LEFT JOIN CHECK_IN ci
         ON ci.MaHoiVien = hv.MaHoiVien AND ci.MaChiNhanh = $1
       LEFT JOIN LATERAL (
         SELECT gdv.TenGoi AS "TenGoi", dk.NgayKetThuc AS "NgayKetThuc"
         FROM DANG_KY_GOI dk
         JOIN HOA_DON hd ON hd.MaHoaDon = dk.MaHoaDon
         JOIN GOI_DICH_VU gdv ON gdv.MaGoi = dk.MaGoi
         WHERE dk.MaHoiVien = hv.MaHoiVien
           AND hd.MaChiNhanh = $1
           AND dk.TrangThai = 'Đang hiệu lực'
         ORDER BY dk.NgayKetThuc DESC
         LIMIT 1
       ) active_package ON TRUE
       WHERE EXISTS (
         SELECT 1
         FROM HOA_DON hd
         WHERE hd.MaHoiVien = hv.MaHoiVien
           AND hd.MaChiNhanh = $1
           AND hd.TrangThai = 'Đã thanh toán'
       )
       GROUP BY hv.MaHoiVien, hv.HoTen, hv.SDT, hv.Email, hh.TenHang,
                active_package."TenGoi", active_package."NgayKetThuc"
       HAVING MAX(ci.ThoiGianVao) IS NULL
          OR MAX(ci.ThoiGianVao) < (CURRENT_TIMESTAMP - $2::integer * INTERVAL '1 day')
       ORDER BY "LanCuoiCheckIn" ASC NULLS FIRST
       LIMIT 200`,
      [branchId, inactiveDays],
    );

    return { expiringMembers, inactiveMembers };
  },

  async getPtPerformance(branchId: string, month?: string) {
    if (!branchId) {
      throw new AppError(400, 'BRANCH_REQUIRED', 'Thiếu branchId');
    }

    const targetMonth = month ?? new Date().toISOString().slice(0, 7);
    const { rows } = await dbPool.query(
      `SELECT nv.MaNhanVien AS "ptId",
              nv.HoTen AS "ptName",
              COUNT(lh.MaLichHen) AS "totalSessions",
              COUNT(*) FILTER (WHERE lh.TrangThai = 'Đã hoàn thành') AS "completedSessions",
              COUNT(*) FILTER (WHERE lh.TrangThai = 'Hủy') AS "cancelledSessions",
              COUNT(lh.DiemDanhGia) AS "ratingCount",
              ROUND(AVG(lh.DiemDanhGia), 2) AS "avgRating",
              COALESCE(
                ROUND(
                  SUM(
                    (EXTRACT(EPOCH FROM (lh.KetThuc - lh.BatDau)) / 3600)::numeric
                  ) FILTER (WHERE lh.TrangThai = 'Đã hoàn thành'),
                  1
                ),
                0
              ) AS "hoursWorked"
       FROM NHAN_VIEN nv
       LEFT JOIN LICH_HEN_PT lh
         ON lh.MaNhanVien = nv.MaNhanVien
        AND lh.MaChiNhanh = $1
        AND TO_CHAR(lh.NgayTap, 'YYYY-MM') = $2
       WHERE nv.LoaiNhanVien = 'HLV'
         AND EXISTS (
           SELECT 1
           FROM LICH_SU_CONG_TAC ls
           WHERE ls.MaNhanVien = nv.MaNhanVien
             AND ls.MaChiNhanh = $1
             AND ls.ChucVuTaiChiNhanh = 'HLV'
             AND ls.NgayBatDau < (TO_DATE($2 || '-01', 'YYYY-MM-DD') + INTERVAL '1 month')
             AND COALESCE(ls.NgayKetThuc, 'infinity'::timestamp)
                 >= TO_DATE($2 || '-01', 'YYYY-MM-DD')
         )
       GROUP BY nv.MaNhanVien, nv.HoTen
       ORDER BY "completedSessions" DESC`,
      [branchId, targetMonth],
    );
    return { branchId, month: targetMonth, trainers: rows };
  },
};
