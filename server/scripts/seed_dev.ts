import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Pool } from 'pg';
import { generateOpaqueToken, hashPassword } from '../src/utils/password.js';

async function main() {
  const adminUrl = process.env['SEED_ADMIN_DATABASE_URL'];
  if (!adminUrl) {
    throw new Error('SEED_ADMIN_DATABASE_URL is required');
  }

  const pool = new Pool({ connectionString: adminUrl });
  const devPassword = `Dev#${generateOpaqueToken(6)}`;
  const kioskSecret = `Kiosk#${generateOpaqueToken(8)}`;
  const pwHash = hashPassword(devPassword);
  const kioskHash = hashPassword(kioskSecret);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Membership Tiers
    await client.query(`
      INSERT INTO public.HANG_HOI_VIEN (MaHang, TenHang, DieuKienChiTieu, TyLeChietKhau) VALUES
        ('SILVER', 'Silver', 0, 0.000),
        ('GOLD', 'Gold', 10000000, 0.050),
        ('PLATINUM', 'Platinum', 25000000, 0.100)
      ON CONFLICT (MaHang) DO NOTHING;
    `);

    // 2. Active Branches
    await client.query(`
      INSERT INTO public.CHI_NHANH (MaChiNhanh, TenChiNhanh, TrangThai, DiaChi, SoDienThoai, GioMoCua, GioDongCua, SucChua) VALUES
        ('CN01', 'FitnessLife Quận 1 — Lê Lợi', 'Đang hoạt động', '123 Lê Lợi, Q.1, TP.HCM', '0901000001', '00:00:00', '23:59:00', 200),
        ('CN02', 'FitnessLife Quận 3 — Võ Văn Tần', 'Đang hoạt động', '45 Võ Văn Tần, Q.3, TP.HCM', '0901000002', '00:00:00', '23:59:00', 150)
      ON CONFLICT (MaChiNhanh) DO UPDATE SET
        GioMoCua = EXCLUDED.GioMoCua,
        GioDongCua = EXCLUDED.GioDongCua,
        TrangThai = EXCLUDED.TrangThai;
    `);

    // 3. Packages & Branch Availability (DEC-10)
    await client.query(`
      INSERT INTO public.GOI_DICH_VU (MaGoi, TenGoi, PhanLoaiDichVu, ThoiHanSuDung, DonGiaNiemYet, SoBuoiPT) VALUES
        ('GOI_GYM_3M', 'Gói Gym Tiêu Chuẩn 3 tháng', 'Gym', 90, 1800000, NULL),
        ('GOI_PT_12', 'Gói PT 1-1 Cơ bản (12 buổi)', 'PT 1-1', 90, 6000000, 12),
        ('GOI_SPA_10', 'Gói Phục Hồi & Spa (10 lượt)', 'Spa', 60, 2500000, NULL)
      ON CONFLICT (MaGoi) DO NOTHING;

      INSERT INTO public.DICH_VU_CHI_NHANH (MaChiNhanh, MaGoi, TrangThai) VALUES
        ('CN01', 'GOI_GYM_3M', 'Đang hoạt động'),
        ('CN01', 'GOI_PT_12', 'Đang hoạt động'),
        ('CN01', 'GOI_SPA_10', 'Đang hoạt động'),
        ('CN02', 'GOI_GYM_3M', 'Đang hoạt động'),
        ('CN02', 'GOI_PT_12', 'Đang hoạt động'),
        ('CN02', 'GOI_SPA_10', 'Tạm ngừng')
      ON CONFLICT (MaChiNhanh, MaGoi) DO UPDATE SET TrangThai = EXCLUDED.TrangThai;
    `);

    // 4. Products & Stock (in-stock + out-of-stock)
    await client.query(`
      INSERT INTO public.SAN_PHAM (MaSanPham, TenSanPham, DonGiaNiemYet, LoaiSanPham) VALUES
        ('SP_WHEY_01', 'Whey Protein Isolate 2kg', 1450000, 'Thực phẩm bổ sung'),
        ('SP_BOTTLE_01', 'Bình nước giữ nhiệt 750ml', 290000, 'Phụ kiện')
      ON CONFLICT (MaSanPham) DO NOTHING;

      INSERT INTO public.TON_KHO (MaSanPham, MaChiNhanh, SoLuongTon, NguongCanhBao) VALUES
        ('SP_WHEY_01', 'CN01', 25, 10),
        ('SP_WHEY_01', 'CN02', 8, 10),
        ('SP_BOTTLE_01', 'CN01', 0, 5),
        ('SP_BOTTLE_01', 'CN02', 12, 5)
      ON CONFLICT (MaSanPham, MaChiNhanh) DO UPDATE SET SoLuongTon = EXCLUDED.SoLuongTon;
    `);

    // 5. Staff & PT Weekly Shifts
    await client.query(`
      INSERT INTO public.NHAN_VIEN (MaNhanVien, MaChiNhanh, HoTen, SDT, Email, CCCD, GioiTinh, NgaySinh, LoaiNhanVien, MucLuongCoBan) VALUES
        ('NV_LT_01', 'CN01', 'Phạm Thu Hà', '0902000001', 'frontdesk.cn01@fitnesslife.local', '079095000001', 'Nữ', '1997-04-10', 'Lễ tân', 9000000),
        ('NV_PT_01', 'CN01', 'Trần Đức Huy', '0902000002', 'trainer.cn01@fitnesslife.local', '079095000002', 'Nam', '1994-08-20', 'HLV', 12000000),
        ('NV_BM_01', 'CN01', 'Nguyễn Thanh Bình', '0902000003', 'manager.cn01@fitnesslife.local', '079095000003', 'Nam', '1990-02-15', 'Quản lý chi nhánh', 22000000),
        ('NV_HQ_01', 'CN01', 'Lê Hoàng Minh', '0902000004', 'hq.admin@fitnesslife.local', '079095000004', 'Nam', '1988-11-05', 'Quản lý chi nhánh', 35000000)
      ON CONFLICT (MaNhanVien) DO NOTHING;

      INSERT INTO public.LICH_SU_CONG_TAC (MaLichSu, MaNhanVien, MaChiNhanh, NgayBatDau, NgayKetThuc, ChucVuTaiChiNhanh) VALUES
        ('LSCT_LT_01', 'NV_LT_01', 'CN01', '2025-01-01 08:00:00', NULL, 'Lễ tân'),
        ('LSCT_PT_01', 'NV_PT_01', 'CN01', '2025-01-01 08:00:00', NULL, 'HLV'),
        ('LSCT_BM_01', 'NV_BM_01', 'CN01', '2025-01-01 08:00:00', NULL, 'Quản lý chi nhánh'),
        ('LSCT_HQ_01', 'NV_HQ_01', 'CN01', '2025-01-01 08:00:00', NULL, 'Quản lý chi nhánh')
      ON CONFLICT (MaLichSu) DO NOTHING;
    `);

    for (let dow = 2; dow <= 8; dow += 1) {
      await client.query(
        `
        INSERT INTO public.LICH_LAM_VIEC_PT (MaLichLamViec, MaNhanVien, MaChiNhanh, ThuTrongTuan, GioBatDau, GioKetThuc, TrangThai)
        VALUES ($1, 'NV_PT_01', 'CN01', $2, '07:00:00', '21:00:00', 'Đang áp dụng')
        ON CONFLICT (MaLichLamViec) DO NOTHING;
        `,
        [`LLV_PT01_D${dow}`, dow],
      );
    }

    // 6. Members + Active/Expired Packages + Completed PT session for Review
    await client.query(`
      INSERT INTO public.HOI_VIEN (MaHoiVien, MaHang, HoTen, SDT, Email, CCCD, GioiTinh, NgaySinh, NgayDangKy) VALUES
        ('HV_ACTIVE', 'SILVER', 'Nguyễn Minh Anh', '0903000001', 'member.active@fitnesslife.local', '079096000001', 'Nữ', '1996-05-12', CURRENT_DATE - INTERVAL '60 days'),
        ('HV_EXPIRED', 'SILVER', 'Trần Văn Hết Hạn', '0903000002', 'member.expired@fitnesslife.local', '079096000002', 'Nam', '1992-09-18', CURRENT_DATE - INTERVAL '180 days')
      ON CONFLICT (MaHoiVien) DO NOTHING;

      INSERT INTO public.HOA_DON (MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, NgayLap, GiamGia, KenhLap, HinhThucThanhToan, TrangThai) VALUES
        ('HD_SEED_ACT', 'NV_LT_01', 'HV_ACTIVE', 'CN01', CURRENT_TIMESTAMP - INTERVAL '10 days', 0, 'Offline', 'VNPay', 'Chưa thanh toán'),
        ('HD_SEED_EXP', 'NV_LT_01', 'HV_EXPIRED', 'CN01', CURRENT_TIMESTAMP - INTERVAL '120 days', 0, 'Offline', 'Tiền mặt', 'Chưa thanh toán')
      ON CONFLICT (MaHoaDon) DO NOTHING;

      INSERT INTO public.CHI_TIET_DICH_VU (MaHoaDon, MaGoi, SoLuong, DonGia) VALUES
        ('HD_SEED_ACT', 'GOI_GYM_3M', 1, 1800000),
        ('HD_SEED_ACT', 'GOI_PT_12', 1, 6000000),
        ('HD_SEED_EXP', 'GOI_GYM_3M', 1, 1800000)
      ON CONFLICT (MaHoaDon, MaGoi) DO NOTHING;

      INSERT INTO public.DANG_KY_GOI (MaDangKy, MaHoiVien, MaGoi, MaHoaDon, NgayBatDau, NgayKetThuc, TrangThai) VALUES
        ('DK_SEED_GYM', 'HV_ACTIVE', 'GOI_GYM_3M', 'HD_SEED_ACT', CURRENT_DATE, CURRENT_DATE, 'Chờ thanh toán'),
        ('DK_SEED_PT', 'HV_ACTIVE', 'GOI_PT_12', 'HD_SEED_ACT', CURRENT_DATE, CURRENT_DATE, 'Chờ thanh toán'),
        ('DK_SEED_EXP', 'HV_EXPIRED', 'GOI_GYM_3M', 'HD_SEED_EXP', CURRENT_DATE, CURRENT_DATE, 'Chờ thanh toán')
      ON CONFLICT (MaDangKy) DO NOTHING;
    `);

    // Pay HD_SEED_ACT & HD_SEED_EXP via official sp_thanh_toan_hoa_don
    await client.query("CALL public.sp_thanh_toan_hoa_don('HD_SEED_ACT', 'VNPay')");
    await client.query("CALL public.sp_thanh_toan_hoa_don('HD_SEED_EXP', 'Tiền mặt')");
    await client.query(`
      UPDATE public.DANG_KY_GOI
      SET SoBuoiConLai = 12
      WHERE MaDangKy = 'DK_SEED_PT' AND SoBuoiConLai = 0;
    `);
    await client.query(`
      UPDATE public.DANG_KY_GOI
      SET NgayBatDau = CURRENT_DATE - INTERVAL '120 days',
          NgayKetThuc = CURRENT_DATE - INTERVAL '30 days',
          TrangThai = 'Hết hạn'
      WHERE MaDangKy = 'DK_SEED_EXP';
    `);

    // Create 1 completed PT appointment for HV_ACTIVE so History & Reviews can test rating 1-5 stars
    const ptPkg = await client.query<{ madangky: string }>(
      "SELECT MaDangKy AS madangky FROM public.DANG_KY_GOI WHERE MaHoiVien = 'HV_ACTIVE' AND MaGoi = 'GOI_PT_12' LIMIT 1",
    );
    const dkPtId = ptPkg.rows[0]?.madangky;
    if (dkPtId) {
      const existingCompleted = await client.query(
        "SELECT 1 FROM public.LICH_HEN_PT WHERE MaLichHen = 'LH_SEED_DONE'",
      );
      if (existingCompleted.rowCount === 0) {
        await client.query(
          "CALL public.sp_dat_lich_hen_pt('LH_SEED_DONE', 'HV_ACTIVE', 'NV_PT_01', 'CN01', CURRENT_DATE, '07:00:00', '08:00:00')",
        );
        await client.query(
          "UPDATE public.LICH_HEN_PT SET TrangThai = 'Đã hoàn thành' WHERE MaLichHen = 'LH_SEED_DONE'",
        );
      }
    }

    // 7. Auth Accounts (TAI_KHOAN) & Kiosk Device (THIET_BI_KIOSK)
    await client.query(
      `
      INSERT INTO public.TAI_KHOAN (MaTaiKhoan, Email, PasswordHash, VaiTro, MaHoiVien, MaNhanVien, EmailDaXacThuc, TrangThai) VALUES
        ('TK_DEV_MEMBER', 'member.active@fitnesslife.local', $1, 'member', 'HV_ACTIVE', NULL, TRUE, 'Hoạt động'),
        ('TK_DEV_FRONTDESK', 'frontdesk.cn01@fitnesslife.local', $1, 'front_desk', NULL, 'NV_LT_01', TRUE, 'Hoạt động'),
        ('TK_DEV_TRAINER', 'trainer.cn01@fitnesslife.local', $1, 'personal_trainer', NULL, 'NV_PT_01', TRUE, 'Hoạt động'),
        ('TK_DEV_MANAGER', 'manager.cn01@fitnesslife.local', $1, 'branch_manager', NULL, 'NV_BM_01', TRUE, 'Hoạt động'),
        ('TK_DEV_HQ', 'hq.admin@fitnesslife.local', $1, 'headquarters', NULL, 'NV_HQ_01', TRUE, 'Hoạt động')
      ON CONFLICT (MaTaiKhoan) DO UPDATE SET
        PasswordHash = EXCLUDED.PasswordHash,
        EmailDaXacThuc = TRUE,
        TrangThai = 'Hoạt động';
      `,
      [pwHash],
    );

    await client.query(
      `
      INSERT INTO public.THIET_BI_KIOSK (MaThietBi, MaChiNhanh, TenThietBi, CuaKiemSoat, DeviceSecretHash, TrangThai) VALUES
        ('KIOSK-CN01-01', 'CN01', 'Kiosk Cổng Chính CN01', 'Cổng chính', $1, 'Hoạt động')
      ON CONFLICT (MaThietBi) DO UPDATE SET
        DeviceSecretHash = EXCLUDED.DeviceSecretHash,
        TrangThai = 'Hoạt động';
      `,
      [kioskHash],
    );

    await client.query('COMMIT');

    await client.query('REFRESH MATERIALIZED VIEW public.mv_thong_ke_checkin_thang');
    await client.query('REFRESH MATERIALIZED VIEW public.mv_doanh_thu_thang_chinhanh');

    const outPath = resolve(process.cwd(), '..', '.env.dev-accounts.json');
    writeFileSync(
      outPath,
      JSON.stringify(
        {
          note: 'Local development test credentials only (gitignored via .env.*).',
          sharedUserPassword: devPassword,
          accounts: [
            { role: 'member', email: 'member.active@fitnesslife.local', maHoiVien: 'HV_ACTIVE' },
            { role: 'front_desk', email: 'frontdesk.cn01@fitnesslife.local', branchId: 'CN01' },
            { role: 'personal_trainer', email: 'trainer.cn01@fitnesslife.local', branchId: 'CN01' },
            { role: 'branch_manager', email: 'manager.cn01@fitnesslife.local', branchId: 'CN01' },
            { role: 'headquarters', email: 'hq.admin@fitnesslife.local' },
          ],
          kioskDevice: {
            maThietBi: 'KIOSK-CN01-01',
            branchId: 'CN01',
            deviceSecret: kioskSecret,
          },
          extraTestMembers: {
            expiredMemberId: 'HV_EXPIRED',
            completedPtAppointmentId: 'LH_SEED_DONE',
            suspendedSpaBranch: 'CN02',
            outOfStockProduct: 'SP_BOTTLE_01',
          },
        },
        null,
        2,
      ),
      'utf8',
    );

    console.log('SEED_DEV_OK');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

void main();
