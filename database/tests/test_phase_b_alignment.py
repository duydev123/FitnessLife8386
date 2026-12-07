import os
import psycopg2

PASS = os.environ["PGPASSWORD"]
DSN = f"host=127.0.0.1 port=5434 dbname=fitnesslife_p24_b_test user=fitnesslife password={PASS}"

conn = psycopg2.connect(DSN)
conn.autocommit = True
cur = conn.cursor()

results = []
def check_raises(name, fn, expected_sqlstate=None):
    try:
        fn()
        results.append((name, "FAIL (did not raise)"))
    except psycopg2.Error as e:
        if expected_sqlstate and e.pgcode != expected_sqlstate:
            results.append((name, f"FAIL (sqlstate {e.pgcode} != {expected_sqlstate}: {e.pgerror})"))
        else:
            results.append((name, f"PASS ({e.pgcode})"))

def run_as(role, sql):
    c = psycopg2.connect(DSN)
    c.autocommit = True
    cr = c.cursor()
    cr.execute(f"SET ROLE {role}")
    try:
        cr.execute(sql)
        try:
            return cr.fetchall()
        except psycopg2.ProgrammingError:
            return None
    finally:
        c.close()

# Setup clean test data via psycopg2 + HQ procedures as fitnesslife_hq
cur.execute("""
INSERT INTO HANG_HOI_VIEN(MaHang, TenHang, DieuKienChiTieu, TyLeChietKhau) VALUES ('SILVER','Silver',0,0) ON CONFLICT DO NOTHING;
INSERT INTO CHI_NHANH(MaChiNhanh, TenChiNhanh, TrangThai, DiaChi, SoDienThoai, GioMoCua, GioDongCua, SucChua)
VALUES ('CN01','Quận 1','Đang hoạt động','123 Nguyễn Huệ','0901000001','06:00','22:00',200) ON CONFLICT DO NOTHING;
INSERT INTO HOI_VIEN(MaHoiVien, MaHang, HoTen, SDT, Email, CCCD, GioiTinh, NgaySinh)
VALUES ('HV001','SILVER','Nguyen Van A','0902000001','a@example.com','079199000001','Nam','1999-01-01') ON CONFLICT DO NOTHING;
INSERT INTO NHAN_VIEN(MaNhanVien, MaChiNhanh, HoTen, SDT, Email, CCCD, LoaiNhanVien, MucLuongCoBan)
VALUES ('NV001','CN01','Le Tan B','0903000001','b@example.com','079199000002','Lễ tân',8000000) ON CONFLICT DO NOTHING;
""")

# 1. UIDEC-06: fitnesslife_hq executes approved HQ procedures
run_as("fitnesslife_hq", "CALL sp_hq_tao_chi_nhanh('CN99', 'Chi nhánh 99', 'Đang hoạt động', '99 Lê Lợi', '0909999999', '06:00', '22:00', 150)")
run_as("fitnesslife_hq", "CALL sp_hq_tao_goi_dich_vu('GOI_PT1', 'PT 1-1 Test', 'PT 1-1', 90, 5000000, 10)")
run_as("fitnesslife_hq", "CALL sp_hq_tao_nhan_vien('NV_PT1', 'CN01', 'HLV Test', '0908888881', 'pt1@example.com', '079199000099', 'Nam', '1995-05-05', 'HCM', 'HLV', 10000000, 'LS_PT1_1', (CURRENT_DATE - 5)::timestamp)")
results.append(("01_hq_executes_approved_sps", "PASS"))

# 2. UIDEC-06: Role isolation tests
check_raises("02a_app_blocked_hq_sp", lambda: run_as("fitnesslife_app", "CALL sp_hq_tao_san_pham('SP99','Test',100000,'Phụ kiện')"), "42501")
check_raises("02b_auth_blocked_hq_sp", lambda: run_as("fitnesslife_auth", "CALL sp_hq_tao_san_pham('SP99','Test',100000,'Phụ kiện')"), "42501")
check_raises("02c_hq_blocked_direct_dml", lambda: run_as("fitnesslife_hq", "UPDATE CHI_NHANH SET SucChua = 999 WHERE MaChiNhanh='CN01'"), "42501")
check_raises("02d_hq_blocked_auth_tables", lambda: run_as("fitnesslife_hq", "SELECT * FROM TAI_KHOAN"), "42501")
check_raises("02e_hq_blocked_tokens", lambda: run_as("fitnesslife_hq", "SELECT * FROM TOKEN_XAC_THUC"), "42501")

# 3. UIDEC-01: Existing 3 payment methods accepted; MoMo & Chuyen khoan rejected
for idx, pm in enumerate(["Tiền mặt", "VNPay", "Thẻ"], 1):
    hd = f"HD_PM_{idx}"
    cur.execute("INSERT INTO HOA_DON(MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, KenhLap, HinhThucThanhToan) VALUES (%s, 'NV001', 'HV001', 'CN01', 'Offline', %s)", (hd, pm))
    cur.execute("INSERT INTO CHI_TIET_DICH_VU(MaHoaDon, MaGoi, SoLuong, DonGia) VALUES (%s, 'GOI_PT1', 1, 5000000)", (hd,))
    cur.execute("INSERT INTO DANG_KY_GOI(MaDangKy, MaHoiVien, MaGoi, MaHoaDon, NgayBatDau, NgayKetThuc) VALUES (%s, 'HV001', 'GOI_PT1', %s, CURRENT_DATE, CURRENT_DATE + 90)", (f"DKG_PM_{idx}", hd))
    run_as("fitnesslife_app", f"CALL sp_thanh_toan_hoa_don('{hd}', '{pm}')")
results.append(("03a_three_existing_payment_methods_ok", "PASS"))

check_raises("03b_momo_rejected", lambda: cur.execute("INSERT INTO HOA_DON(MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, KenhLap, HinhThucThanhToan) VALUES ('HD_MOMO', 'NV001', 'HV001', 'CN01', 'Offline', 'Ví MoMo')"), "23514")
check_raises("03c_bank_transfer_rejected", lambda: cur.execute("INSERT INTO HOA_DON(MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, KenhLap, HinhThucThanhToan) VALUES ('HD_CK', 'NV001', 'HV001', 'CN01', 'Offline', 'Chuyển khoản')"), "23514")

# 4. UIDEC-03: Branch service availability + entitlement preservation
check_raises("04a_dvcn_duplicate_pk", lambda: cur.execute("INSERT INTO DICH_VU_CHI_NHANH(MaChiNhanh, MaGoi, TrangThai) VALUES ('CN01', 'GOI_PT1', 'Đang hoạt động')"), "23505")
check_raises("04b_dvcn_invalid_fk", lambda: cur.execute("INSERT INTO DICH_VU_CHI_NHANH(MaChiNhanh, MaGoi, TrangThai) VALUES ('CN_BAD', 'GOI_PT1', 'Đang hoạt động')"), "23503")
check_raises("04c_dvcn_invalid_status", lambda: run_as("fitnesslife_app", "CALL sp_cap_nhat_trang_thai_dich_vu_chi_nhanh('CN01', 'GOI_PT1', 'Ngừng hẳn')"), "22023")
check_raises("04d_dvcn_direct_update_blocked", lambda: run_as("fitnesslife_app", "UPDATE DICH_VU_CHI_NHANH SET TrangThai='Tạm ngừng'"), "42501")

run_as("fitnesslife_app", "CALL sp_cap_nhat_trang_thai_dich_vu_chi_nhanh('CN01', 'GOI_PT1', 'Tạm ngừng')")
cur.execute("SELECT TrangThai FROM DANG_KY_GOI WHERE MaDangKy='DKG_PM_1'")
dkg_status = cur.fetchone()[0]
cur.execute("CALL sp_checkin('HV001', 'CN01', 'Cổng 1', 'Kiosk 1', (CURRENT_DATE::timestamp + INTERVAL '9 hours')::timestamp, NULL, NULL, NULL, NULL)")
ci_res = cur.fetchone()
results.append(("04e_disable_service_preserves_paid_entitlement_and_checkin", "PASS" if dkg_status == 'Đang hiệu lực' and ci_res[0] is True else f"FAIL {dkg_status} {ci_res}"))
cur.execute("CALL sp_checkout('HV001', (CURRENT_DATE::timestamp + INTERVAL '10 hours')::timestamp, NULL, NULL, NULL, NULL)")
run_as("fitnesslife_app", "CALL sp_cap_nhat_trang_thai_dich_vu_chi_nhanh('CN01', 'GOI_PT1', 'Đang hoạt động')")

# 5. UIDEC-07 & UIDEC-06: Employee transfer preserves commission attribution before & after transfer
# Session 1 on CURRENT_DATE + 1 at CN01 (before transfer)
cur.execute("CALL sp_dat_lich_hen_pt('LH_B1', 'HV001', 'NV_PT1', 'CN01', (CURRENT_DATE + 1)::date, '09:00', '10:00')")
cur.execute("UPDATE LICH_HEN_PT SET TrangThai='Đã hoàn thành' WHERE MaLichHen='LH_B1'")
# Transfer NV_PT1 from CN01 to CN99 on CURRENT_DATE + 5
run_as("fitnesslife_hq", "CALL sp_hq_dieu_chuyen_nhan_vien('NV_PT1', 'CN99', 'HLV', (CURRENT_DATE + 5)::timestamp, 'LS_PT1_2')")
# Session 2 on CURRENT_DATE + 10 at CN99 (after transfer)
cur.execute("CALL sp_dat_lich_hen_pt('LH_B2', 'HV001', 'NV_PT1', 'CN99', (CURRENT_DATE + 10)::date, '09:00', '10:00')")
cur.execute("UPDATE LICH_HEN_PT SET TrangThai='Đã hoàn thành' WHERE MaLichHen='LH_B2'")

cur.execute("SELECT EXTRACT(MONTH FROM CURRENT_DATE + 1)::int, EXTRACT(YEAR FROM CURRENT_DATE + 1)::int")
m1, y1 = cur.fetchone()
rows = run_as("fitnesslife_hq", f"SELECT MaChiNhanh, SoBuoiDay, TongHoaHong FROM fn_tinh_hoa_hong_pt_thang({m1}, {y1}, 50000) WHERE MaNhanVien='NV_PT1' ORDER BY MaChiNhanh")
expected = [('CN01', 1, 50000), ('CN99', 1, 50000)]
got = [(r[0], r[1], int(r[2])) for r in rows]
results.append(("05_commission_preserved_across_transfer", "PASS" if got == expected else f"FAIL {got}"))

for k, v in results:
    print(f"{k}: {v}")
conn.close()
