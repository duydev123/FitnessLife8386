import os
import psycopg2
from concurrent.futures import ThreadPoolExecutor

PASS = os.environ["PGPASSWORD"]
DSN = f"host=127.0.0.1 port=5434 dbname=fitnesslife_p24_auth_test user=fitnesslife password={PASS}"

conn = psycopg2.connect(DSN)
conn.autocommit = True
cur = conn.cursor()

# Clean previous test rows if re-run
cur.execute("""
DELETE FROM PHIEN_DANG_NHAP;
DELETE FROM TOKEN_XAC_THUC;
DELETE FROM OAUTH_LIEN_KET;
DELETE FROM TAI_KHOAN;
DELETE FROM THIET_BI_KIOSK;
""")

cur.execute("""
INSERT INTO HANG_HOI_VIEN(MaHang, TenHang, DieuKienChiTieu, TyLeChietKhau) VALUES ('SILVER','Silver',0,0) ON CONFLICT DO NOTHING;
INSERT INTO CHI_NHANH(MaChiNhanh, TenChiNhanh, TrangThai, DiaChi, SoDienThoai, GioMoCua, GioDongCua, SucChua)
VALUES ('CN01','Quận 1','Đang hoạt động','123 Nguyễn Huệ','0901000001','06:00','22:00',200) ON CONFLICT DO NOTHING;
INSERT INTO CHI_NHANH(MaChiNhanh, TenChiNhanh, TrangThai, DiaChi, SoDienThoai, GioMoCua, GioDongCua, SucChua)
VALUES ('CN02','Quận 7','Đang hoạt động','456 Nguyễn Văn Linh','0901000002','06:00','22:00',200) ON CONFLICT DO NOTHING;
INSERT INTO HOI_VIEN(MaHoiVien, MaHang, HoTen, SDT, Email, CCCD, GioiTinh, NgaySinh)
VALUES ('HV001','SILVER','Nguyen Van A','0902000001','a@example.com','079199000001','Nam','1999-01-01') ON CONFLICT DO NOTHING;
INSERT INTO NHAN_VIEN(MaNhanVien, MaChiNhanh, HoTen, SDT, Email, CCCD, LoaiNhanVien, MucLuongCoBan)
VALUES ('NV001','CN01','Le Tan B','0903000001','b@example.com','079199000002','Lễ tân',8000000) ON CONFLICT DO NOTHING;
""")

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

# 1. Public registration via sp_auth_dang_ky_hoi_vien
cur.execute("CALL sp_auth_dang_ky_hoi_vien('TK001', 'User1@Example.com ', '$2b$12$hash1', 'TOK001', 'hash_tok_001', (CURRENT_TIMESTAMP + INTERVAL '1 hour')::timestamp)")
cur.execute("SELECT Email, VaiTro, TrangThai, EmailDaXacThuc FROM TAI_KHOAN WHERE MaTaiKhoan='TK001'")
row = cur.fetchone()
results.append(("01_register_normalized_member", "PASS" if row == ('user1@example.com', 'member', 'Chờ xác thực', False) else f"FAIL {row}"))

# 2. Duplicate email & Case-insensitive duplicate email
check_raises("02_duplicate_email_case_insensitive", lambda: cur.execute("CALL sp_auth_dang_ky_hoi_vien('TK002', 'USER1@example.COM', '$2b$12$hash2', 'TOK002', 'hash_tok_002', (CURRENT_TIMESTAMP + INTERVAL '1 hour')::timestamp)"), "23505")

# 3. Invalid profile reference (non-existent HOI_VIEN)
check_raises("03_invalid_profile_fk", lambda: cur.execute("INSERT INTO TAI_KHOAN(MaTaiKhoan, Email, PasswordHash, VaiTro, MaHoiVien) VALUES ('TK_BAD','bad@example.com','h','member','HV_NONE')"), "23503")

# 4. Unauthorized role assignment / linking violation
check_raises("04a_member_with_nhanvien_blocked", lambda: cur.execute("INSERT INTO TAI_KHOAN(MaTaiKhoan, Email, PasswordHash, VaiTro, MaNhanVien) VALUES ('TK_ESC1','esc1@example.com','h','member','NV001')"), "23514")
check_raises("04b_staff_without_nhanvien_blocked", lambda: cur.execute("INSERT INTO TAI_KHOAN(MaTaiKhoan, Email, PasswordHash, VaiTro) VALUES ('TK_ESC2','esc2@example.com','h','front_desk')"), "23514")

# 5. Concurrent token consumption (2 parallel threads)
def consume_tok(_):
    c = psycopg2.connect(DSN)
    c.autocommit = True
    cr = c.cursor()
    cr.execute("CALL sp_auth_xac_thuc_token('hash_tok_001', 'EMAIL_VERIFY', NULL, NULL, NULL)")
    res = cr.fetchone()
    c.close()
    return res

with ThreadPoolExecutor(max_workers=2) as ex:
    conc_res = list(ex.map(consume_tok, [1, 2]))
successes = [r for r in conc_res if r[0] is True]
reuses = [r for r in conc_res if r[0] is False and r[2] == 'TOKEN_ALREADY_USED']
results.append(("05_concurrent_token_consumption", "PASS" if len(successes) == 1 and len(reuses) == 1 else f"FAIL {conc_res}"))

# 6. Token reuse
cur.execute("CALL sp_auth_xac_thuc_token('hash_tok_001', 'EMAIL_VERIFY', NULL, NULL, NULL)")
r_reuse = cur.fetchone()
results.append(("06_token_reuse_rejected", "PASS" if r_reuse == (False, None, 'TOKEN_ALREADY_USED') else f"FAIL {r_reuse}"))

# 7. Expired token
cur.execute("INSERT INTO TOKEN_XAC_THUC(MaToken, MaTaiKhoan, LoaiToken, TokenHash, NgayTao, HetHanLuc) VALUES ('TOK_EXP','TK001','PASSWORD_RESET','hash_exp', CURRENT_TIMESTAMP - INTERVAL '2 hours', CURRENT_TIMESTAMP - INTERVAL '1 hour')")
cur.execute("CALL sp_auth_xac_thuc_token('hash_exp', 'PASSWORD_RESET', NULL, NULL, NULL)")
r_exp = cur.fetchone()
results.append(("07_expired_token_rejected", "PASS" if r_exp == (False, None, 'TOKEN_EXPIRED') else f"FAIL {r_exp}"))

# 8. Link verified active member to HOI_VIEN + duplicate member account check
cur.execute("CALL sp_auth_lien_ket_hoi_vien('TK001', 'HV001')")
cur.execute("CALL sp_auth_dang_ky_hoi_vien('TK003', 'user3@example.com', '$2b$12$hash3', 'TOK003', 'hash_tok_003', (CURRENT_TIMESTAMP + INTERVAL '1 hour')::timestamp)")
check_raises("08a_unverified_link_blocked", lambda: cur.execute("CALL sp_auth_lien_ket_hoi_vien('TK003', 'HV001')"), "42501")
cur.execute("CALL sp_auth_xac_thuc_token('hash_tok_003', 'EMAIL_VERIFY', NULL, NULL, NULL)")
check_raises("08b_duplicate_member_account_blocked", lambda: cur.execute("CALL sp_auth_lien_ket_hoi_vien('TK003', 'HV001')"), "23505")

# 9. OAuth-only account (PasswordHash NULL) + Duplicate OAuth identity
cur.execute("INSERT INTO TAI_KHOAN(MaTaiKhoan, Email, PasswordHash, VaiTro, EmailDaXacThuc, TrangThai) VALUES ('TK_OAUTH', 'oauth@example.com', NULL, 'member', TRUE, 'Hoạt động')")
cur.execute("INSERT INTO OAUTH_LIEN_KET(MaLienKet, MaTaiKhoan, NhaCungCap, ProviderUserId, Email) VALUES ('OA001', 'TK_OAUTH', 'google', 'google-sub-123', 'oauth@example.com')")
check_raises("09_duplicate_oauth_identity", lambda: cur.execute("INSERT INTO OAUTH_LIEN_KET(MaLienKet, MaTaiKhoan, NhaCungCap, ProviderUserId, Email) VALUES ('OA002', 'TK001', 'google', 'google-sub-123', 'user1@example.com')"), "23505")

# 10. Refresh token rotation, reuse revocation
cur.execute("INSERT INTO PHIEN_DANG_NHAP(MaPhien, MaTaiKhoan, RefreshTokenHash, HetHanLuc) VALUES ('PH001', 'TK001', 'rt_hash_1', (CURRENT_TIMESTAMP + INTERVAL '7 days')::timestamp)")
cur.execute("CALL sp_auth_xoay_refresh_token('rt_hash_1', 'PH002', 'rt_hash_2', (CURRENT_TIMESTAMP + INTERVAL '7 days')::timestamp, '127.0.0.1', 'Mozilla', NULL, NULL, NULL)")
r_rot = cur.fetchone()
cur.execute("CALL sp_auth_xoay_refresh_token('rt_hash_1', 'PH003', 'rt_hash_3', (CURRENT_TIMESTAMP + INTERVAL '7 days')::timestamp, '127.0.0.1', 'Mozilla', NULL, NULL, NULL)")
r_reuse_rt = cur.fetchone()
cur.execute("SELECT ThuHoiLuc, LyDoThuHoi FROM PHIEN_DANG_NHAP WHERE MaPhien='PH002'")
ph2 = cur.fetchone()
results.append(("10_refresh_rotation_and_reuse_revoke", "PASS" if r_rot[0] is True and r_reuse_rt[2] == 'SESSION_REVOKED' and ph2[1] == 'TOKEN_REUSE_DETECTED' else f"FAIL {r_rot} {r_reuse_rt} {ph2}"))

# 11. Disabled account auto-revokes active sessions
cur.execute("INSERT INTO PHIEN_DANG_NHAP(MaPhien, MaTaiKhoan, RefreshTokenHash, HetHanLuc) VALUES ('PH004', 'TK003', 'rt_hash_4', (CURRENT_TIMESTAMP + INTERVAL '7 days')::timestamp)")
cur.execute("UPDATE TAI_KHOAN SET TrangThai = 'Tạm khóa' WHERE MaTaiKhoan = 'TK003'")
cur.execute("SELECT LyDoThuHoi FROM PHIEN_DANG_NHAP WHERE MaPhien='PH004'")
results.append(("11_disabled_account_revokes_session", "PASS" if cur.fetchone()[0] == 'ACCOUNT_DISABLED' else "FAIL"))

# 12. Kiosk branch isolation
check_raises("12a_kiosk_invalid_branch", lambda: cur.execute("INSERT INTO THIET_BI_KIOSK(MaThietBi, MaChiNhanh, TenThietBi, CuaKiemSoat, DeviceSecretHash) VALUES ('KSK_BAD','CN_NONE','Kiosk X','Cửa 1','sec_hash')"), "23503")
cur.execute("INSERT INTO THIET_BI_KIOSK(MaThietBi, MaChiNhanh, TenThietBi, CuaKiemSoat, DeviceSecretHash) VALUES ('KSK01','CN01','Kiosk Q1','Cổng chính','sec_hash_1') ON CONFLICT DO NOTHING")
results.append(("12b_kiosk_registered_cn01", "PASS"))

# 13. Unauthorized access: fitnesslife_app blocked
def test_app_blocked(sql):
    c = psycopg2.connect(DSN)
    c.autocommit = True
    cr = c.cursor()
    cr.execute("SET ROLE fitnesslife_app")
    try:
        cr.execute(sql)
    finally:
        c.close()

check_raises("13a_app_blocked_select_taikhoan", lambda: test_app_blocked("SELECT PasswordHash FROM TAI_KHOAN"), "42501")
check_raises("13b_app_blocked_select_token", lambda: test_app_blocked("SELECT TokenHash FROM TOKEN_XAC_THUC"), "42501")
check_raises("13c_app_blocked_exec_auth_sp", lambda: test_app_blocked("CALL sp_auth_dang_ky_hoi_vien('TK_X','x@x.com','h','t','th',CURRENT_TIMESTAMP::timestamp)"), "42501")

# 14. fitnesslife_auth role isolation
def test_auth_role():
    c = psycopg2.connect(DSN)
    c.autocommit = True
    cr = c.cursor()
    cr.execute("SET ROLE fitnesslife_auth")
    cr.execute("SELECT MaHoiVien, Email FROM HOI_VIEN LIMIT 1")
    cr.execute("SELECT MaTaiKhoan, VaiTro FROM TAI_KHOAN LIMIT 1")
    c.close()

test_auth_role()
results.append(("14a_auth_role_can_query_auth_and_lookup", "PASS"))

def test_auth_blocked_business():
    c = psycopg2.connect(DSN)
    c.autocommit = True
    cr = c.cursor()
    cr.execute("SET ROLE fitnesslife_auth")
    try:
        cr.execute("SELECT * FROM TON_KHO")
    finally:
        c.close()
check_raises("14b_auth_role_blocked_from_ton_kho", test_auth_blocked_business, "42501")

for k, v in results:
    print(f"{k}: {v}")
conn.close()
