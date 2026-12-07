import os
import psycopg2
from concurrent.futures import ThreadPoolExecutor

PASS = os.environ["PGPASSWORD"]
DSN = f"host=127.0.0.1 port=5434 dbname=fitnesslife_p243_fresh user=fitnesslife password={PASS}"

conn = psycopg2.connect(DSN)
conn.autocommit = True
cur = conn.cursor()

# Seed base entities
cur.execute("""
INSERT INTO HANG_HOI_VIEN VALUES ('SILVER','Silver',0,0) ON CONFLICT DO NOTHING;
INSERT INTO CHI_NHANH VALUES ('CN01','Quận 1','Đang hoạt động','123 Nguyễn Huệ','0901000001','06:00','22:00',200) ON CONFLICT DO NOTHING;
INSERT INTO CHI_NHANH VALUES ('CN02','Quận 7','Đang hoạt động','456 Nguyễn Văn Linh','0901000002','06:00','22:00',200) ON CONFLICT DO NOTHING;
INSERT INTO HOI_VIEN VALUES ('HV001','SILVER','Nguyen Van A','0902000001','a@example.com','079199000001','Nam','1999-01-01') ON CONFLICT DO NOTHING;
INSERT INTO NHAN_VIEN VALUES ('NV001','CN01','Le Tan B','0903000001','b@example.com','079199000002','Nam','1995-01-01','HCM','Lễ tân',8000000) ON CONFLICT DO NOTHING;
INSERT INTO NHAN_VIEN VALUES ('NV_PT1','CN01','HLV 1','0903000002','pt1@example.com','079199000003','Nam','1994-01-01','HCM','HLV',10000000) ON CONFLICT DO NOTHING;
INSERT INTO LICH_SU_CONG_TAC VALUES ('LS_PT1','NV_PT1','CN01',(CURRENT_DATE - 30)::timestamp,NULL,'HLV') ON CONFLICT DO NOTHING;
INSERT INTO SAN_PHAM VALUES ('SP01','Whey Protein',1500000,'Thực phẩm bổ sung') ON CONFLICT DO NOTHING;
INSERT INTO TON_KHO(MaSanPham, MaChiNhanh, SoLuongTon) VALUES ('SP01','CN01',15) ON CONFLICT DO NOTHING;
INSERT INTO TON_KHO(MaSanPham, MaChiNhanh, SoLuongTon) VALUES ('SP01','CN02',20) ON CONFLICT DO NOTHING;
INSERT INTO GOI_DICH_VU VALUES ('GOI_PT','PT 1-1 Pro','PT 1-1',90,5000000,10) ON CONFLICT DO NOTHING;
INSERT INTO DICH_VU_CHI_NHANH(MaChiNhanh, MaGoi, TrangThai) VALUES ('CN01','GOI_PT','Đang hoạt động') ON CONFLICT DO NOTHING;
INSERT INTO DICH_VU_CHI_NHANH(MaChiNhanh, MaGoi, TrangThai) VALUES ('CN02','GOI_PT','Đang hoạt động') ON CONFLICT DO NOTHING;
""")

res = []
def expect_err(name, fn, code=None):
    try:
        fn()
        res.append((name, "FAIL (no error)"))
    except psycopg2.Error as e:
        if code and e.pgcode != code:
            res.append((name, f"FAIL (sqlstate {e.pgcode} != {code}: {e.pgerror})"))
        else:
            res.append((name, f"PASS ({e.pgcode})"))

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

# ==================== TASK A: DEC-09 TESTS (19 scenarios) ====================
# 1. Existing inventory preserved
cur.execute("SELECT SoLuongTon, NguongCanhBao FROM TON_KHO WHERE MaSanPham='SP01' AND MaChiNhanh='CN01'")
r1 = cur.fetchone()
res.append(("DEC09_01_existing_preserved", "PASS" if r1 == (15, 10) else f"FAIL {r1}"))

# 2. Threshold = 0
run_as("fitnesslife_app", "CALL sp_cap_nhat_nguong_canh_bao_ton_kho('CN01', 'SP01', 0)")
cur.execute("SELECT NguongCanhBao FROM TON_KHO WHERE MaSanPham='SP01' AND MaChiNhanh='CN01'")
res.append(("DEC09_02_threshold_zero", "PASS" if cur.fetchone()[0] == 0 else "FAIL"))

# 3. Threshold > 0
run_as("fitnesslife_app", "CALL sp_cap_nhat_nguong_canh_bao_ton_kho('CN01', 'SP01', 15)")
cur.execute("SELECT NguongCanhBao FROM TON_KHO WHERE MaSanPham='SP01' AND MaChiNhanh='CN01'")
res.append(("DEC09_03_threshold_gt_zero", "PASS" if cur.fetchone()[0] == 15 else "FAIL"))

# 4. Negative threshold rejected
expect_err("DEC09_04_negative_rejected", lambda: run_as("fitnesslife_app", "CALL sp_cap_nhat_nguong_canh_bao_ton_kho('CN01', 'SP01', -1)"), "22023")

# 5. NULL threshold rejected
expect_err("DEC09_05_null_rejected", lambda: run_as("fitnesslife_app", "CALL sp_cap_nhat_nguong_canh_bao_ton_kho('CN01', 'SP01', NULL)"), "22004")

# 6-9. Derived status boundaries (0 -> Het hang, < threshold -> Sap het, = threshold -> Sap het, > threshold -> Binh thuong)
run_as("fitnesslife_app", "CALL sp_cap_nhat_nguong_canh_bao_ton_kho('CN01', 'SP01', 15)")
cur.execute("SELECT TrangThaiTonKho FROM v_ton_kho_chi_nhanh WHERE MaChiNhanh='CN01' AND MaSanPham='SP01'")
st_eq = cur.fetchone()[0] # 15 <= 15 -> Sắp hết hàng
run_as("fitnesslife_app", "CALL sp_cap_nhat_nguong_canh_bao_ton_kho('CN01', 'SP01', 10)")
cur.execute("SELECT TrangThaiTonKho FROM v_ton_kho_chi_nhanh WHERE MaChiNhanh='CN01' AND MaSanPham='SP01'")
st_gt = cur.fetchone()[0] # 15 > 10 -> Bình thường
run_as("fitnesslife_app", "CALL sp_cap_nhat_nguong_canh_bao_ton_kho('CN01', 'SP01', 20)")
cur.execute("SELECT TrangThaiTonKho FROM v_ton_kho_chi_nhanh WHERE MaChiNhanh='CN01' AND MaSanPham='SP01'")
st_lt = cur.fetchone()[0] # 15 < 20 -> Sắp hết hàng
res.append(("DEC09_07_08_09_derived_boundaries", "PASS" if (st_eq, st_gt, st_lt) == ('Sắp hết hàng', 'Bình thường', 'Sắp hết hàng') else f"FAIL {(st_eq, st_gt, st_lt)}"))

# 10-12. Different thresholds at 2 branches; updating CN01 preserves CN02 & stock qty
cur.execute("SELECT NguongCanhBao, SoLuongTon FROM TON_KHO WHERE MaChiNhanh='CN02' AND MaSanPham='SP01'")
cn2_val = cur.fetchone()
cur.execute("SELECT SoLuongTon FROM TON_KHO WHERE MaChiNhanh='CN01' AND MaSanPham='SP01'")
cn1_qty = cur.fetchone()[0]
res.append(("DEC09_10_11_12_branch_isolation_and_qty_unchanged", "PASS" if cn2_val == (10, 20) and cn1_qty == 15 else f"FAIL {cn2_val} {cn1_qty}"))

# 13-14. Payment (to 0 -> Hết hàng!) & Invoice cancellation preserve threshold (20)
cur.execute("INSERT INTO HOA_DON(MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, KenhLap, HinhThucThanhToan) VALUES ('HD_TH1','NV001','HV001','CN01','Offline','Tiền mặt')")
cur.execute("INSERT INTO CHI_TIET_SAN_PHAM(MaHoaDon, MaSanPham, SoLuong, DonGia) VALUES ('HD_TH1','SP01',15,1500000)")
run_as("fitnesslife_app", "CALL sp_thanh_toan_hoa_don('HD_TH1', 'Tiền mặt')")
cur.execute("SELECT SoLuongTon, NguongCanhBao, TrangThaiTonKho FROM v_ton_kho_chi_nhanh WHERE MaChiNhanh='CN01' AND MaSanPham='SP01'")
after_pay = cur.fetchone() # (0, 20, 'Hết hàng')
run_as("fitnesslife_app", "CALL sp_huy_hoa_don('HD_TH1', 'Test restore', TRUE)")
cur.execute("SELECT SoLuongTon, NguongCanhBao FROM TON_KHO WHERE MaChiNhanh='CN01' AND MaSanPham='SP01'")
after_cancel = cur.fetchone() # (15, 20)
res.append(("DEC09_06_13_14_zero_and_pay_cancel_preserve_threshold", "PASS" if after_pay == (0, 20, 'Hết hàng') and after_cancel == (15, 20) else f"FAIL {after_pay} {after_cancel}"))

# 15-16. Stock transfer dispatch & receipt preserve thresholds (CN01=20, CN02=10)
run_as("fitnesslife_app", "CALL sp_tao_phieu_chuyen_kho('PCK_TH1','CN01','CN02','NV001')")
cur.execute("INSERT INTO CHI_TIET_PHIEU_CHUYEN_KHO VALUES ('CT_TH1','PCK_TH1','SP01',5)")
run_as("fitnesslife_app", "CALL sp_xuat_phieu_chuyen_kho('PCK_TH1')")
run_as("fitnesslife_app", "CALL sp_nhan_phieu_chuyen_kho('PCK_TH1')")
cur.execute("SELECT (SELECT NguongCanhBao FROM TON_KHO WHERE MaChiNhanh='CN01' AND MaSanPham='SP01'), (SELECT NguongCanhBao FROM TON_KHO WHERE MaChiNhanh='CN02' AND MaSanPham='SP01')")
th_after_tr = cur.fetchone()
res.append(("DEC09_15_16_transfer_preserves_threshold", "PASS" if th_after_tr == (20, 10) else f"FAIL {th_after_tr}"))

# 17. Concurrent stock deduction & threshold update
cur.execute("INSERT INTO HOA_DON(MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, KenhLap, HinhThucThanhToan) VALUES ('HD_TH_C','NV001','HV001','CN01','Offline','Thẻ')")
cur.execute("INSERT INTO CHI_TIET_SAN_PHAM(MaHoaDon, MaSanPham, SoLuong, DonGia) VALUES ('HD_TH_C','SP01',2,1500000)")
def pay_c(_):
    run_as("fitnesslife_app", "CALL sp_thanh_toan_hoa_don('HD_TH_C', 'Thẻ')")
def upd_th(_):
    run_as("fitnesslife_app", "CALL sp_cap_nhat_nguong_canh_bao_ton_kho('CN01', 'SP01', 12)")
with ThreadPoolExecutor(max_workers=2) as ex:
    f1 = ex.submit(pay_c, 1)
    f2 = ex.submit(upd_th, 2)
    f1.result(); f2.result()
cur.execute("SELECT SoLuongTon, NguongCanhBao FROM TON_KHO WHERE MaChiNhanh='CN01' AND MaSanPham='SP01'")
c_res = cur.fetchone() # 15 - 5 (transfer) - 2 (pay) = 8, threshold = 12
res.append(("DEC09_17_concurrent_pay_and_threshold", "PASS" if c_res == (8, 12) else f"FAIL {c_res}"))

# 18. Unauthorized runtime role (fitnesslife_auth) rejected
expect_err("DEC09_18_auth_role_blocked", lambda: run_as("fitnesslife_auth", "CALL sp_cap_nhat_nguong_canh_bao_ton_kho('CN01','SP01',5)"), "42501")

# ==================== TASK B: DEC-10 TESTS (20 scenarios + concurrency) ====================
# 1. Active service allows valid purchase & creates entitlement
cur.execute("INSERT INTO HOA_DON(MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, KenhLap, HinhThucThanhToan) VALUES ('HD_S1','NV001','HV001','CN01','Offline','VNPay')")
cur.execute("INSERT INTO CHI_TIET_DICH_VU(MaHoaDon, MaGoi, SoLuong, DonGia) VALUES ('HD_S1','GOI_PT',1,5000000)")
cur.execute("INSERT INTO DANG_KY_GOI(MaDangKy, MaHoiVien, MaGoi, MaHoaDon, NgayBatDau, NgayKetThuc) VALUES ('DKG_S1','HV001','GOI_PT','HD_S1',CURRENT_DATE, CURRENT_DATE + 90)")
run_as("fitnesslife_app", "CALL sp_thanh_toan_hoa_don('HD_S1', 'VNPay')")
# Book an existing appointment LH_EX1 while active
run_as("fitnesslife_app", "CALL sp_dat_lich_hen_pt('LH_EX1','HV001','NV_PT1','CN01',(CURRENT_DATE + 1)::date,'08:00','09:00')")
res.append(("DEC10_01_active_purchase_and_booking_ok", "PASS"))

# Create a pending invoice HD_PEND while active, then suspend CN01 GOI_PT
cur.execute("INSERT INTO HOA_DON(MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, KenhLap, HinhThucThanhToan) VALUES ('HD_PEND','NV001','HV001','CN01','Offline','Tiền mặt')")
cur.execute("INSERT INTO CHI_TIET_DICH_VU(MaHoaDon, MaGoi, SoLuong, DonGia) VALUES ('HD_PEND','GOI_PT',1,5000000)")
run_as("fitnesslife_app", "CALL sp_cap_nhat_trang_thai_dich_vu_chi_nhanh('CN01','GOI_PT','Tạm ngừng')")

# 2. Suspended service rejects new purchase (both new CHI_TIET_DICH_VU and paying pre-existing pending HD_PEND)
cur.execute("INSERT INTO HOA_DON(MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, KenhLap, HinhThucThanhToan) VALUES ('HD_S2','NV001','HV001','CN01','Offline','Tiền mặt')")
expect_err("DEC10_02a_suspended_rejects_ctdv_insert", lambda: cur.execute("INSERT INTO CHI_TIET_DICH_VU(MaHoaDon, MaGoi, SoLuong, DonGia) VALUES ('HD_S2','GOI_PT',1,5000000)"), "P0001")
expect_err("DEC10_02b_suspended_rejects_pending_payment", lambda: run_as("fitnesslife_app", "CALL sp_thanh_toan_hoa_don('HD_PEND','Tiền mặt')"), "P0001")

# 3. Suspended service rejects new PT booking at CN01
expect_err("DEC10_03_suspended_rejects_pt_booking", lambda: run_as("fitnesslife_app", "CALL sp_dat_lich_hen_pt('LH_NEW_FAIL','HV001','NV_PT1','CN01',(CURRENT_DATE + 2)::date,'08:00','09:00')"), "P0001")

# 4. Active service at another branch (CN02) allows eligible booking (with a PT at CN02)
cur.execute("INSERT INTO NHAN_VIEN VALUES ('NV_PT2','CN02','HLV 2','0903000009','pt2@example.com','079199000009','Nam','1994-01-01','HCM','HLV',10000000) ON CONFLICT DO NOTHING")
cur.execute("INSERT INTO LICH_SU_CONG_TAC VALUES ('LS_PT2','NV_PT2','CN02',(CURRENT_DATE - 10)::timestamp,NULL,'HLV') ON CONFLICT DO NOTHING")
run_as("fitnesslife_app", "CALL sp_dat_lich_hen_pt('LH_CN02','HV001','NV_PT2','CN02',(CURRENT_DATE + 2)::date,'10:00','11:00')")
res.append(("DEC10_04_other_branch_active_allows_booking", "PASS"))

# 5-10. Existing membership, remaining sessions, expiration, paid invoice, existing appt preserved; no auto-refund
cur.execute("SELECT TrangThai, SoBuoiConLai, NgayKetThuc FROM DANG_KY_GOI WHERE MaDangKy='DKG_S1'")
dkg_state = cur.fetchone()
cur.execute("SELECT TrangThai FROM HOA_DON WHERE MaHoaDon='HD_S1'")
hd_state = cur.fetchone()[0]
cur.execute("SELECT TrangThai FROM LICH_HEN_PT WHERE MaLichHen='LH_EX1'")
lh_state = cur.fetchone()[0]
res.append(("DEC10_05_to_10_entitlements_and_appts_preserved", "PASS" if dkg_state[0] == 'Đang hiệu lực' and dkg_state[1] == 10 and hd_state == 'Đã thanh toán' and lh_state == 'Đã đặt' else f"FAIL {dkg_state} {hd_state} {lh_state}"))

# 11. Reactivation restores new purchase & booking
run_as("fitnesslife_app", "CALL sp_cap_nhat_trang_thai_dich_vu_chi_nhanh('CN01','GOI_PT','Đang hoạt động')")
run_as("fitnesslife_app", "CALL sp_thanh_toan_hoa_don('HD_PEND','Tiền mặt')")
run_as("fitnesslife_app", "CALL sp_dat_lich_hen_pt('LH_REACT','HV001','NV_PT1','CN01',(CURRENT_DATE + 2)::date,'08:00','09:00')")
res.append(("DEC10_11_reactivation_restores", "PASS"))

# 12-16. Branch isolation, unauthorized update, duplicate PK, HQ new branch/package provisioning
expect_err("DEC10_13_auth_role_blocked", lambda: run_as("fitnesslife_auth", "CALL sp_cap_nhat_trang_thai_dich_vu_chi_nhanh('CN01','GOI_PT','Tạm ngừng')"), "42501")
expect_err("DEC10_14_duplicate_pk", lambda: cur.execute("INSERT INTO DICH_VU_CHI_NHANH VALUES ('CN01','GOI_PT','Đang hoạt động')"), "23505")
run_as("fitnesslife_hq", "CALL sp_hq_tao_chi_nhanh('CN88','CN 88','Đang hoạt động','88 ABC','0908888888','06:00','22:00',100)")
run_as("fitnesslife_hq", "CALL sp_hq_tao_goi_dich_vu('GOI_88','Goi 88','Gym',30,1000000,NULL)")
cur.execute("SELECT COUNT(*) FROM DICH_VU_CHI_NHANH WHERE MaChiNhanh='CN88' AND MaGoi='GOI_88'")
res.append(("DEC10_15_16_hq_provisioning_associations", "PASS" if cur.fetchone()[0] == 1 else "FAIL"))

# 18-19. Concurrent suspension vs payment & concurrent suspension vs PT booking
cur.execute("INSERT INTO HOA_DON(MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, KenhLap, HinhThucThanhToan) VALUES ('HD_RACE','NV001','HV001','CN01','Offline','Tiền mặt')")
cur.execute("INSERT INTO CHI_TIET_DICH_VU(MaHoaDon, MaGoi, SoLuong, DonGia) VALUES ('HD_RACE','GOI_PT',1,5000000)")
def t_suspend(_):
    run_as("fitnesslife_app", "CALL sp_cap_nhat_trang_thai_dich_vu_chi_nhanh('CN01','GOI_PT','Tạm ngừng')")
def t_pay(_):
    try:
        run_as("fitnesslife_app", "CALL sp_thanh_toan_hoa_don('HD_RACE','Tiền mặt')")
        return "PAID"
    except psycopg2.Error as e:
        return f"REJECTED:{e.pgcode}"
with ThreadPoolExecutor(max_workers=2) as ex:
    fs = ex.submit(t_suspend, 1)
    fp = ex.submit(t_pay, 2)
    fs.result(); p_out = fp.result()
cur.execute("SELECT TrangThai FROM HOA_DON WHERE MaHoaDon='HD_RACE'")
hd_race_st = cur.fetchone()[0]
# Either paid before suspend took lock, or rejected after suspend took lock — never inconsistent
res.append(("DEC10_18_concurrent_suspend_vs_pay", "PASS" if (p_out == "PAID" and hd_race_st == "Đã thanh toán") or (p_out.startswith("REJECTED:") and hd_race_st == "Chưa thanh toán") else f"FAIL {p_out} {hd_race_st}"))

def t_reactivate(_):
    run_as("fitnesslife_app", "CALL sp_cap_nhat_trang_thai_dich_vu_chi_nhanh('CN01','GOI_PT','Đang hoạt động')")
def t_book(_):
    try:
        run_as("fitnesslife_app", "CALL sp_dat_lich_hen_pt('LH_RACE','HV001','NV_PT1','CN01',(CURRENT_DATE + 4)::date,'09:00','10:00')")
        return "BOOKED"
    except psycopg2.Error as e:
        return f"REJECTED:{e.pgcode}"
with ThreadPoolExecutor(max_workers=2) as ex:
    f1 = ex.submit(t_reactivate, 1)
    f2 = ex.submit(t_book, 2)
    f1.result(); b_out = f2.result()
cur.execute("SELECT COUNT(*) FROM LICH_HEN_PT WHERE MaLichHen='LH_RACE'")
lh_cnt = cur.fetchone()[0]
res.append(("DEC10_19_concurrent_reactivate_vs_book", "PASS" if (b_out == "BOOKED" and lh_cnt == 1) or (b_out.startswith("REJECTED:") and lh_cnt == 0) else f"FAIL {b_out} {lh_cnt}"))

for k, v in res:
    print(f"{k}: {v}")
conn.close()
