import json
import os
from pathlib import Path
import psycopg2

OUT_PATH = Path(__file__).resolve().parent.parent / "results" / "S0_baseline" / "data_integrity_report.json"

ALL_TABLES = [
    "HANG_HOI_VIEN", "CHI_NHANH", "GOI_DICH_VU", "SAN_PHAM", "NHAN_VIEN",
    "LICH_SU_CONG_TAC", "HOI_VIEN", "TON_KHO", "HOA_DON", "CHI_TIET_SAN_PHAM",
    "CHI_TIET_DICH_VU", "DANG_KY_GOI", "LICH_LAM_VIEC_PT", "LICH_HEN_PT",
    "CHECK_IN", "PHIEU_CHUYEN_KHO", "CHI_TIET_PHIEU_CHUYEN_KHO",
]

FK_CHECKS = [
    ("HOI_VIEN -> HANG_HOI_VIEN", "SELECT COUNT(*) FROM HOI_VIEN a LEFT JOIN HANG_HOI_VIEN b ON a.MaHang = b.MaHang WHERE b.MaHang IS NULL"),
    ("NHAN_VIEN -> CHI_NHANH", "SELECT COUNT(*) FROM NHAN_VIEN a LEFT JOIN CHI_NHANH b ON a.MaChiNhanh = b.MaChiNhanh WHERE b.MaChiNhanh IS NULL"),
    ("LICH_SU_CONG_TAC -> NHAN_VIEN", "SELECT COUNT(*) FROM LICH_SU_CONG_TAC a LEFT JOIN NHAN_VIEN b ON a.MaNhanVien = b.MaNhanVien WHERE b.MaNhanVien IS NULL"),
    ("LICH_SU_CONG_TAC -> CHI_NHANH", "SELECT COUNT(*) FROM LICH_SU_CONG_TAC a LEFT JOIN CHI_NHANH b ON a.MaChiNhanh = b.MaChiNhanh WHERE b.MaChiNhanh IS NULL"),
    ("TON_KHO -> SAN_PHAM", "SELECT COUNT(*) FROM TON_KHO a LEFT JOIN SAN_PHAM b ON a.MaSanPham = b.MaSanPham WHERE b.MaSanPham IS NULL"),
    ("TON_KHO -> CHI_NHANH", "SELECT COUNT(*) FROM TON_KHO a LEFT JOIN CHI_NHANH b ON a.MaChiNhanh = b.MaChiNhanh WHERE b.MaChiNhanh IS NULL"),
    ("PHIEU_CHUYEN_KHO -> CHI_NHANH (Xuat)", "SELECT COUNT(*) FROM PHIEU_CHUYEN_KHO a LEFT JOIN CHI_NHANH b ON a.MaChiNhanhXuat = b.MaChiNhanh WHERE b.MaChiNhanh IS NULL"),
    ("PHIEU_CHUYEN_KHO -> CHI_NHANH (Nhap)", "SELECT COUNT(*) FROM PHIEU_CHUYEN_KHO a LEFT JOIN CHI_NHANH b ON a.MaChiNhanhNhap = b.MaChiNhanh WHERE b.MaChiNhanh IS NULL"),
    ("PHIEU_CHUYEN_KHO -> NHAN_VIEN", "SELECT COUNT(*) FROM PHIEU_CHUYEN_KHO a LEFT JOIN NHAN_VIEN b ON a.MaNhanVien = b.MaNhanVien WHERE b.MaNhanVien IS NULL"),
    ("CHI_TIET_PHIEU_CHUYEN_KHO -> PHIEU_CHUYEN_KHO", "SELECT COUNT(*) FROM CHI_TIET_PHIEU_CHUYEN_KHO a LEFT JOIN PHIEU_CHUYEN_KHO b ON a.MaPhieu = b.MaPhieu WHERE b.MaPhieu IS NULL"),
    ("CHI_TIET_PHIEU_CHUYEN_KHO -> SAN_PHAM", "SELECT COUNT(*) FROM CHI_TIET_PHIEU_CHUYEN_KHO a LEFT JOIN SAN_PHAM b ON a.MaSanPham = b.MaSanPham WHERE b.MaSanPham IS NULL"),
    ("HOA_DON -> NHAN_VIEN (when not null)", "SELECT COUNT(*) FROM HOA_DON a LEFT JOIN NHAN_VIEN b ON a.MaNhanVien = b.MaNhanVien WHERE a.MaNhanVien IS NOT NULL AND b.MaNhanVien IS NULL"),
    ("HOA_DON -> HOI_VIEN", "SELECT COUNT(*) FROM HOA_DON a LEFT JOIN HOI_VIEN b ON a.MaHoiVien = b.MaHoiVien WHERE b.MaHoiVien IS NULL"),
    ("HOA_DON -> CHI_NHANH", "SELECT COUNT(*) FROM HOA_DON a LEFT JOIN CHI_NHANH b ON a.MaChiNhanh = b.MaChiNhanh WHERE b.MaChiNhanh IS NULL"),
    ("CHI_TIET_SAN_PHAM -> HOA_DON", "SELECT COUNT(*) FROM CHI_TIET_SAN_PHAM a LEFT JOIN HOA_DON b ON a.MaHoaDon = b.MaHoaDon WHERE b.MaHoaDon IS NULL"),
    ("CHI_TIET_SAN_PHAM -> SAN_PHAM", "SELECT COUNT(*) FROM CHI_TIET_SAN_PHAM a LEFT JOIN SAN_PHAM b ON a.MaSanPham = b.MaSanPham WHERE b.MaSanPham IS NULL"),
    ("CHI_TIET_DICH_VU -> HOA_DON", "SELECT COUNT(*) FROM CHI_TIET_DICH_VU a LEFT JOIN HOA_DON b ON a.MaHoaDon = b.MaHoaDon WHERE b.MaHoaDon IS NULL"),
    ("CHI_TIET_DICH_VU -> GOI_DICH_VU", "SELECT COUNT(*) FROM CHI_TIET_DICH_VU a LEFT JOIN GOI_DICH_VU b ON a.MaGoi = b.MaGoi WHERE b.MaGoi IS NULL"),
    ("DANG_KY_GOI -> HOI_VIEN", "SELECT COUNT(*) FROM DANG_KY_GOI a LEFT JOIN HOI_VIEN b ON a.MaHoiVien = b.MaHoiVien WHERE b.MaHoiVien IS NULL"),
    ("DANG_KY_GOI -> GOI_DICH_VU", "SELECT COUNT(*) FROM DANG_KY_GOI a LEFT JOIN GOI_DICH_VU b ON a.MaGoi = b.MaGoi WHERE b.MaGoi IS NULL"),
    ("DANG_KY_GOI -> HOA_DON", "SELECT COUNT(*) FROM DANG_KY_GOI a LEFT JOIN HOA_DON b ON a.MaHoaDon = b.MaHoaDon WHERE b.MaHoaDon IS NULL"),
    ("LICH_LAM_VIEC_PT -> NHAN_VIEN", "SELECT COUNT(*) FROM LICH_LAM_VIEC_PT a LEFT JOIN NHAN_VIEN b ON a.MaNhanVien = b.MaNhanVien WHERE b.MaNhanVien IS NULL"),
    ("LICH_LAM_VIEC_PT -> CHI_NHANH", "SELECT COUNT(*) FROM LICH_LAM_VIEC_PT a LEFT JOIN CHI_NHANH b ON a.MaChiNhanh = b.MaChiNhanh WHERE b.MaChiNhanh IS NULL"),
    ("LICH_HEN_PT -> HOI_VIEN", "SELECT COUNT(*) FROM LICH_HEN_PT a LEFT JOIN HOI_VIEN b ON a.MaHoiVien = b.MaHoiVien WHERE b.MaHoiVien IS NULL"),
    ("LICH_HEN_PT -> NHAN_VIEN", "SELECT COUNT(*) FROM LICH_HEN_PT a LEFT JOIN NHAN_VIEN b ON a.MaNhanVien = b.MaNhanVien WHERE b.MaNhanVien IS NULL"),
    ("LICH_HEN_PT -> CHI_NHANH", "SELECT COUNT(*) FROM LICH_HEN_PT a LEFT JOIN CHI_NHANH b ON a.MaChiNhanh = b.MaChiNhanh WHERE b.MaChiNhanh IS NULL"),
    ("CHECK_IN -> HOI_VIEN", "SELECT COUNT(*) FROM CHECK_IN a LEFT JOIN HOI_VIEN b ON a.MaHoiVien = b.MaHoiVien WHERE b.MaHoiVien IS NULL"),
    ("CHECK_IN -> CHI_NHANH", "SELECT COUNT(*) FROM CHECK_IN a LEFT JOIN CHI_NHANH b ON a.MaChiNhanh = b.MaChiNhanh WHERE b.MaChiNhanh IS NULL"),
]


def main():
    conn = psycopg2.connect(
        host=os.environ.get("PGHOST", "127.0.0.1"),
        port=int(os.environ.get("PGPORT", "54399")),
        dbname=os.environ.get("PGDATABASE", "fitnesslife_hoang_s0"),
        user=os.environ.get("PGUSER", "postgres"),
    )
    cur = conn.cursor()
    report = {"table_counts": {}, "orphan_fks": {}, "integrity_checks": {}, "distributions": {}}

    print("=== 1. COUNT(*) 17 BANG ===")
    for t in ALL_TABLES:
        cur.execute(f"SELECT COUNT(*) FROM {t};")
        c = int(cur.fetchone()[0])
        report["table_counts"][t] = c
        print(f"  {t:<28} {c:>10,}")

    print("\n=== 2. ORPHAN FOREIGN KEYS ===")
    total_orphans = 0
    for name, sql in FK_CHECKS:
        cur.execute(sql)
        cnt = int(cur.fetchone()[0])
        report["orphan_fks"][name] = cnt
        total_orphans += cnt
        if cnt > 0:
            print(f"  [FAIL] {name}: {cnt} orphans")
    print(f"  Total orphan rows across all 28 FK paths: {total_orphans}")

    print("\n=== 3. INTEGRITY & BUSINESS RULE CHECKS ===")
    checks = {
        "dup_hoivien_sdt": "SELECT COUNT(*) FROM (SELECT SDT FROM HOI_VIEN GROUP BY SDT HAVING COUNT(*) > 1) s",
        "dup_hoivien_cccd": "SELECT COUNT(*) FROM (SELECT CCCD FROM HOI_VIEN GROUP BY CCCD HAVING COUNT(*) > 1) s",
        "dup_checkin_id": "SELECT COUNT(*) FROM (SELECT MaCheckIn FROM CHECK_IN GROUP BY MaCheckIn HAVING COUNT(*) > 1) s",
        "derived_hoivien_mismatch": """
            WITH calc AS (
                SELECT
                    hv.MaHoiVien,
                    hv.TongChiTieuNam,
                    hv.DiemTichLuy,
                    hv.MaHang,
                    COALESCE(SUM(CASE WHEN hd.TrangThai = 'Đã thanh toán' AND EXTRACT(YEAR FROM hd.NgayLap) = EXTRACT(YEAR FROM CURRENT_DATE) THEN hd.ThanhTien ELSE 0 END), 0) AS exp_spent,
                    COALESCE(SUM(CASE WHEN hd.TrangThai = 'Đã thanh toán' THEN FLOOR(hd.ThanhTien / 100000) ELSE 0 END), 0)::int AS exp_pts
                FROM HOI_VIEN hv
                LEFT JOIN HOA_DON hd ON hv.MaHoiVien = hd.MaHoiVien
                GROUP BY hv.MaHoiVien, hv.TongChiTieuNam, hv.DiemTichLuy, hv.MaHang
            )
            SELECT COUNT(*) FROM calc
            WHERE TongChiTieuNam <> exp_spent
               OR DiemTichLuy <> exp_pts
               OR MaHang <> CASE WHEN exp_spent >= 30000000 THEN 'PLATINUM' WHEN exp_spent >= 15000000 THEN 'GOLD' ELSE 'SILVER' END
        """,
        "hoadon_totals_mismatch": """
            WITH sp AS (SELECT MaHoaDon, COALESCE(SUM(ThanhTien), 0) AS s_sp FROM CHI_TIET_SAN_PHAM GROUP BY MaHoaDon),
                 dv AS (SELECT MaHoaDon, COALESCE(SUM(ThanhTien), 0) AS s_dv FROM CHI_TIET_DICH_VU GROUP BY MaHoaDon)
            SELECT COUNT(*) FROM HOA_DON hd
            LEFT JOIN sp ON hd.MaHoaDon = sp.MaHoaDon
            LEFT JOIN dv ON hd.MaHoaDon = dv.MaHoaDon
            WHERE hd.TongTien <> COALESCE(sp.s_sp, 0) + COALESCE(dv.s_dv, 0)
               OR hd.ThanhTien <> hd.TongTien - hd.GiamGia
        """,
        "dkg_invalid_dates": "SELECT COUNT(*) FROM DANG_KY_GOI WHERE NgayKetThuc < NgayBatDau",
        "hoivien_invalid_age_or_reg": "SELECT COUNT(*) FROM HOI_VIEN WHERE NgaySinh > CURRENT_DATE - INTERVAL '15 years' OR NgayDangKy > CURRENT_DATE",
        "hoadon_cancel_invalid": "SELECT COUNT(*) FROM HOA_DON WHERE (TrangThai = 'Đã hủy' AND (NgayHuy IS NULL OR LyDoHuy IS NULL OR NgayHuy < NgayLap)) OR (TrangThai <> 'Đã hủy' AND NgayHuy IS NOT NULL)",
        "checkin_invalid_out": "SELECT COUNT(*) FROM CHECK_IN WHERE ThoiGianRa IS NOT NULL AND ThoiGianRa < ThoiGianVao",
        "disabled_triggers": "SELECT COUNT(*) FROM pg_trigger t JOIN pg_class c ON t.tgrelid = c.oid JOIN pg_namespace n ON c.relnamespace = n.oid WHERE n.nspname = 'public' AND NOT t.tgisinternal AND t.tgenabled <> 'O'",
    }
    for k, sql in checks.items():
        cur.execute(sql)
        v = int(cur.fetchone()[0])
        report["integrity_checks"][k] = v
        print(f"  {k:<30}: {v} {'(PASS)' if v == 0 else '(ALERT)'}")

    cur.execute("SHOW session_replication_role;")
    rep_role = cur.fetchone()[0]
    report["integrity_checks"]["session_replication_role"] = rep_role
    print(f"  {'session_replication_role':<30}: {rep_role}")

    # Check overlapping check-ins by the same member (data observation for Q05!)
    cur.execute("""
        SELECT COUNT(*) FROM (
            SELECT c1.MaHoiVien
            FROM CHECK_IN c1
            JOIN CHECK_IN c2
              ON c1.MaHoiVien = c2.MaHoiVien
             AND c1.MaCheckIn < c2.MaCheckIn
             AND c1.ThoiGianVao <= COALESCE(c2.ThoiGianRa, c2.ThoiGianVao + INTERVAL '2 hours')
             AND COALESCE(c1.ThoiGianRa, c1.ThoiGianVao + INTERVAL '2 hours') >= c2.ThoiGianVao
            LIMIT 1000
        ) s;
    """)
    overlap_cnt = int(cur.fetchone()[0])
    report["integrity_checks"]["overlapping_member_checkins_sample"] = overlap_cnt
    print(f"  {'overlapping_member_checkins':<30}: {overlap_cnt}")

    cur.execute("SELECT DATE_TRUNC('month', ThoiGianVao)::date::text AS m, COUNT(*) FROM CHECK_IN GROUP BY m ORDER BY m;")
    report["distributions"]["checkin_by_month"] = cur.fetchall()

    cur.execute("SELECT MaChiNhanh, COUNT(*) FROM CHECK_IN GROUP BY MaChiNhanh ORDER BY MaChiNhanh;")
    report["distributions"]["checkin_by_branch"] = cur.fetchall()

    cur.execute("SELECT TrangThai, COUNT(*) FROM HOA_DON GROUP BY TrangThai ORDER BY TrangThai;")
    report["distributions"]["hoadon_by_status"] = cur.fetchall()

    conn.close()
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nSaved full integrity report to {OUT_PATH}")


if __name__ == "__main__":
    main()
