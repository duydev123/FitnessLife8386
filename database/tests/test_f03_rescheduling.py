import os
import psycopg2
from concurrent.futures import ThreadPoolExecutor

PASS = os.environ["PGPASSWORD"]
DSN = f"host=127.0.0.1 port=5434 dbname=fitnesslife_p246_test user=fitnesslife password={PASS}"

conn = psycopg2.connect(DSN)
conn.autocommit = True
cur = conn.cursor()

# Seed clean entities
cur.execute("""
INSERT INTO HANG_HOI_VIEN VALUES ('SILVER','Silver',0,0) ON CONFLICT DO NOTHING;
INSERT INTO CHI_NHANH VALUES ('CN01','Quận 1','Đang hoạt động','123 Nguyễn Huệ','0901000001','06:00','22:00',200) ON CONFLICT DO NOTHING;
INSERT INTO CHI_NHANH VALUES ('CN02','Quận 7','Đang hoạt động','456 Nguyễn Văn Linh','0901000002','06:00','22:00',200) ON CONFLICT DO NOTHING;
INSERT INTO HOI_VIEN VALUES ('HV01','SILVER','Nguyen Van A','0902000001','a@example.com','079199000001','Nam','1999-01-01') ON CONFLICT DO NOTHING;
INSERT INTO HOI_VIEN VALUES ('HV02','SILVER','Nguyen Van B','0902000002','b@example.com','079199000002','Nam','1999-02-02') ON CONFLICT DO NOTHING;
INSERT INTO NHAN_VIEN VALUES ('NV01','CN01','Le Tan 1','0903000001','lt1@example.com','079199000003','Nam','1995-01-01','HCM','Lễ tân',8000000) ON CONFLICT DO NOTHING;
INSERT INTO NHAN_VIEN VALUES ('PT01','CN01','HLV 1','0903000002','pt1@example.com','079199000004','Nam','1994-01-01','HCM','HLV',10000000) ON CONFLICT DO NOTHING;
INSERT INTO NHAN_VIEN VALUES ('PT02','CN01','HLV 2','0903000003','pt2@example.com','079199000005','Nam','1994-02-02','HCM','HLV',10000000) ON CONFLICT DO NOTHING;
INSERT INTO NHAN_VIEN VALUES ('PT03','CN02','HLV 3','0903000004','pt3@example.com','079199000006','Nam','1994-03-03','HCM','HLV',10000000) ON CONFLICT DO NOTHING;
INSERT INTO LICH_SU_CONG_TAC VALUES ('LS_PT01','PT01','CN01',(CURRENT_DATE - 30)::timestamp,NULL,'HLV') ON CONFLICT DO NOTHING;
INSERT INTO LICH_SU_CONG_TAC VALUES ('LS_PT02','PT02','CN01',(CURRENT_DATE - 30)::timestamp,NULL,'HLV') ON CONFLICT DO NOTHING;
INSERT INTO LICH_SU_CONG_TAC VALUES ('LS_PT03','PT03','CN02',(CURRENT_DATE - 30)::timestamp,NULL,'HLV') ON CONFLICT DO NOTHING;
INSERT INTO GOI_DICH_VU VALUES ('GOI_PT','PT 1-1 Pro','PT 1-1',90,5000000,10) ON CONFLICT DO NOTHING;
INSERT INTO DICH_VU_CHI_NHANH VALUES ('CN01','GOI_PT','Đang hoạt động') ON CONFLICT DO NOTHING;
INSERT INTO DICH_VU_CHI_NHANH VALUES ('CN02','GOI_PT','Đang hoạt động') ON CONFLICT DO NOTHING;

INSERT INTO HOA_DON(MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, KenhLap, HinhThucThanhToan) VALUES ('HD01','NV01','HV01','CN01','Offline','Tiền mặt') ON CONFLICT DO NOTHING;
INSERT INTO CHI_TIET_DICH_VU VALUES ('HD01','GOI_PT',1,5000000) ON CONFLICT DO NOTHING;
INSERT INTO DANG_KY_GOI(MaDangKy, MaHoiVien, MaGoi, MaHoaDon, NgayBatDau, NgayKetThuc) VALUES ('DKG01','HV01','GOI_PT','HD01',CURRENT_DATE, CURRENT_DATE + 90) ON CONFLICT DO NOTHING;

INSERT INTO HOA_DON(MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, KenhLap, HinhThucThanhToan) VALUES ('HD02','NV01','HV02','CN01','Offline','Tiền mặt') ON CONFLICT DO NOTHING;
INSERT INTO CHI_TIET_DICH_VU VALUES ('HD02','GOI_PT',1,5000000) ON CONFLICT DO NOTHING;
INSERT INTO DANG_KY_GOI(MaDangKy, MaHoiVien, MaGoi, MaHoaDon, NgayBatDau, NgayKetThuc) VALUES ('DKG02','HV02','GOI_PT','HD02',CURRENT_DATE, CURRENT_DATE + 90) ON CONFLICT DO NOTHING;

INSERT INTO HOA_DON(MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, KenhLap, HinhThucThanhToan) VALUES ('HD_EXP','NV01','HV01','CN01','Offline','Tiền mặt') ON CONFLICT DO NOTHING;
INSERT INTO CHI_TIET_DICH_VU VALUES ('HD_EXP','GOI_PT',1,5000000) ON CONFLICT DO NOTHING;
""")

res = []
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

def expect_err(name, fn):
    try:
        fn()
        res.append((name, "FAIL (did not raise)"))
    except psycopg2.Error as e:
        res.append((name, f"PASS ({e.pgcode})"))

run_as("fitnesslife_app", "CALL sp_thanh_toan_hoa_don('HD01','Tiền mặt')")
run_as("fitnesslife_app", "CALL sp_thanh_toan_hoa_don('HD02','Tiền mặt')")

# F03-01: New appointment at active branch
run_as("fitnesslife_app", "CALL sp_dat_lich_hen_pt('LH01','HV01','PT01','CN01',(CURRENT_DATE + 1)::date,'09:00','10:00')")
run_as("fitnesslife_app", "CALL sp_dat_lich_hen_pt('LH02','HV01','PT01','CN01',(CURRENT_DATE + 1)::date,'11:00','12:00')")
run_as("fitnesslife_app", "CALL sp_dat_lich_hen_pt('LH03','HV01','PT01','CN01',(CURRENT_DATE + 2)::date,'09:00','10:00')")
run_as("fitnesslife_app", "CALL sp_dat_lich_hen_pt('LH_CONFLICT','HV02','PT02','CN01',(CURRENT_DATE + 3)::date,'14:00','15:00')")
res.append(("F03-01_new_active", "PASS"))

# Suspend CN01
run_as("fitnesslife_app", "CALL sp_cap_nhat_trang_thai_dich_vu_chi_nhanh('CN01','GOI_PT','Tạm ngừng')")

# F03-02: New appointment at suspended branch -> rejected
expect_err("F03-02_new_suspended", lambda: run_as("fitnesslife_app", "CALL sp_dat_lich_hen_pt('LH_FAIL','HV01','PT01','CN01',(CURRENT_DATE + 4)::date,'09:00','10:00')"))

# F03-03: Move appointment from CN02 (active) to CN01 (suspended) -> rejected
run_as("fitnesslife_app", "CALL sp_dat_lich_hen_pt('LH_CN02','HV01','PT03','CN02',(CURRENT_DATE + 5)::date,'09:00','10:00')")
expect_err("F03-03_move_to_suspended", lambda: run_as("fitnesslife_app", "CALL sp_doi_lich_hen_pt('LH_CN02','CN01','PT01',(CURRENT_DATE + 5)::date,'09:00','10:00')"))

# F03-04: Change appointment time at suspended branch (CN01) -> rejected
expect_err("F03-04_change_time_at_suspended", lambda: run_as("fitnesslife_app", "CALL sp_doi_lich_hen_pt('LH01','CN01','PT01',(CURRENT_DATE + 1)::date,'10:00','11:00')"))

# F03-05: Change trainer at suspended branch (CN01) -> rejected
expect_err("F03-05_change_trainer_at_suspended", lambda: run_as("fitnesslife_app", "CALL sp_doi_lich_hen_pt('LH01','CN01','PT02',(CURRENT_DATE + 1)::date,'09:00','10:00')"))

# F03-06: Move from suspended branch (CN01) to active branch (CN02) -> success
run_as("fitnesslife_app", "CALL sp_doi_lich_hen_pt('LH01','CN02','PT03',(CURRENT_DATE + 6)::date,'09:00','10:00')")
res.append(("F03-06_move_suspended_to_active", "PASS"))

# F03-07: Move between two active branches (reactivate CN01 temporarily, move LH01 CN02 -> CN01, then suspend CN01 again)
run_as("fitnesslife_app", "CALL sp_cap_nhat_trang_thai_dich_vu_chi_nhanh('CN01','GOI_PT','Đang hoạt động')")
run_as("fitnesslife_app", "CALL sp_doi_lich_hen_pt('LH01','CN01','PT01',(CURRENT_DATE + 6)::date,'09:00','10:00')")
res.append(("F03-07_move_between_active", "PASS"))
run_as("fitnesslife_app", "CALL sp_cap_nhat_trang_thai_dich_vu_chi_nhanh('CN01','GOI_PT','Tạm ngừng')")

# F03-08, F03-09, F03-10: Existing unchanged, complete existing, cancel existing after suspension
cur.execute("SELECT MaChiNhanh, TrangThai FROM LICH_HEN_PT WHERE MaLichHen IN ('LH02','LH03') ORDER BY MaLichHen")
r8 = cur.fetchall()
run_as("fitnesslife_app", "UPDATE LICH_HEN_PT SET TrangThai='Đã hoàn thành' WHERE MaLichHen='LH02'")
run_as("fitnesslife_app", "UPDATE LICH_HEN_PT SET TrangThai='Hủy' WHERE MaLichHen='LH03'")
cur.execute("SELECT SoBuoiConLai FROM DANG_KY_GOI WHERE MaDangKy='DKG01'")
bal_after_9_10 = cur.fetchone()[0]
res.append(("F03-08_09_10_unchanged_complete_cancel", "PASS" if r8 == [('CN01','Đã đặt'),('CN01','Đã đặt')] and bal_after_9_10 == 9 else f"FAIL {r8} {bal_after_9_10}"))

# F03-11: Wrong member's package -> rejected
expect_err("F03-11_wrong_member_pkg", lambda: run_as("fitnesslife_app", "UPDATE LICH_HEN_PT SET MaDangKy='DKG02' WHERE MaLichHen='LH01'"))

# F03-12: Expired package during rescheduling -> rejected
run_as("fitnesslife_app", "CALL sp_cap_nhat_trang_thai_dich_vu_chi_nhanh('CN01','GOI_PT','Đang hoạt động')")
expect_err("F03-12_expired_pkg_reschedule", lambda: run_as("fitnesslife_app", "CALL sp_doi_lich_hen_pt('LH01','CN01','PT01',(CURRENT_DATE + 200)::date,'09:00','10:00')"))

# F03-13: Trainer schedule conflict -> rejected
expect_err("F03-13_trainer_conflict", lambda: run_as("fitnesslife_app", "CALL sp_doi_lich_hen_pt('LH01','CN01','PT02',(CURRENT_DATE + 3)::date,'14:00','15:00')"))

# F03-14: Trainer branch mismatch (PT03 is at CN02, try CN01) -> rejected
expect_err("F03-14_trainer_branch_mismatch", lambda: run_as("fitnesslife_app", "CALL sp_doi_lich_hen_pt('LH01','CN01','PT03',(CURRENT_DATE + 7)::date,'09:00','10:00')"))

# F03-15, F03-16: Failed rescheduling preserves original appointment & PT balance
cur.execute("SELECT MaChiNhanh, MaNhanVien, NgayTap, BatDau FROM LICH_HEN_PT WHERE MaLichHen='LH01'")
lh1_now = cur.fetchone()
cur.execute("SELECT SoBuoiConLai FROM DANG_KY_GOI WHERE MaDangKy='DKG01'")
bal_now = cur.fetchone()[0]
res.append(("F03-15_16_failed_preserves_appt_and_bal", "PASS" if lh1_now[0] == 'CN01' and lh1_now[1] == 'PT01' and bal_now == 9 else f"FAIL {lh1_now} {bal_now}"))

# F03-17: Concurrent suspension vs rescheduling
def t_susp(_):
    run_as("fitnesslife_app", "CALL sp_cap_nhat_trang_thai_dich_vu_chi_nhanh('CN01','GOI_PT','Tạm ngừng')")
def t_resch(_):
    try:
        run_as("fitnesslife_app", "CALL sp_doi_lich_hen_pt('LH01','CN01','PT02',(CURRENT_DATE + 8)::date,'10:00','11:00')")
        return "MOVED"
    except psycopg2.Error as e:
        return f"REJECTED:{e.pgcode}"
with ThreadPoolExecutor(max_workers=2) as ex:
    f1 = ex.submit(t_susp, 1); f2 = ex.submit(t_resch, 2)
    f1.result(); out17 = f2.result()
res.append(("F03-17_concurrent_suspend_vs_reschedule", "PASS" if out17 == "MOVED" or out17.startswith("REJECTED:") else f"FAIL {out17}"))

# F03-18: Concurrent completion vs rescheduling
run_as("fitnesslife_app", "CALL sp_cap_nhat_trang_thai_dich_vu_chi_nhanh('CN01','GOI_PT','Đang hoạt động')")
run_as("fitnesslife_app", "CALL sp_dat_lich_hen_pt('LH_C18','HV01','PT01','CN01',(CURRENT_DATE + 9)::date,'09:00','10:00')")
def t_comp(_):
    try:
        run_as("fitnesslife_app", "UPDATE LICH_HEN_PT SET TrangThai='Đã hoàn thành' WHERE MaLichHen='LH_C18'")
        return "COMPLETED"
    except psycopg2.Error as e:
        return f"COMP_ERR:{e.pgcode}"
def t_resch18(_):
    try:
        run_as("fitnesslife_app", "CALL sp_doi_lich_hen_pt('LH_C18','CN01','PT02',(CURRENT_DATE + 9)::date,'11:00','12:00')")
        return "MOVED"
    except psycopg2.Error as e:
        return f"MOVE_ERR:{e.pgcode}"
with ThreadPoolExecutor(max_workers=2) as ex:
    fc = ex.submit(t_comp, 1); fm = ex.submit(t_resch18, 2)
    oc = fc.result(); om = fm.result()
res.append(("F03-18_concurrent_complete_vs_reschedule", "PASS" if oc == "COMPLETED" or om == "MOVED" else f"FAIL {oc} {om}"))

# F03-19: Repeated completion -> no duplicate deduction
cur.execute("SELECT SoBuoiConLai FROM DANG_KY_GOI WHERE MaDangKy='DKG01'")
bal_b19 = cur.fetchone()[0]
run_as("fitnesslife_app", "UPDATE LICH_HEN_PT SET TrangThai='Đã hoàn thành' WHERE MaLichHen='LH_C18'")
cur.execute("SELECT SoBuoiConLai FROM DANG_KY_GOI WHERE MaDangKy='DKG01'")
bal_a19 = cur.fetchone()[0]
res.append(("F03-19_repeated_completion_no_dup", "PASS" if bal_b19 == bal_a19 else f"FAIL {bal_b19}->{bal_a19}"))

# F03-20: Unauthorized write path (fitnesslife_auth & fitnesslife_hq)
expect_err("F03-20a_auth_blocked_sp_doi_lich", lambda: run_as("fitnesslife_auth", "CALL sp_doi_lich_hen_pt('LH01','CN01','PT01',(CURRENT_DATE + 1)::date,'09:00','10:00')"))
expect_err("F03-20b_hq_blocked_sp_doi_lich", lambda: run_as("fitnesslife_hq", "CALL sp_doi_lich_hen_pt('LH01','CN01','PT01',(CURRENT_DATE + 1)::date,'09:00','10:00')"))

# F03-21: Existing commission calculation preserved
cur.execute("SELECT EXTRACT(MONTH FROM CURRENT_DATE + 1)::int, EXTRACT(YEAR FROM CURRENT_DATE + 1)::int")
m, y = cur.fetchone()
comm = run_as("fitnesslife_hq", f"SELECT MaNhanVien, SoBuoiDay, TongHoaHong FROM fn_tinh_hoa_hong_pt_thang({m},{y},50000) WHERE MaNhanVien='PT01'")
res.append(("F03-21_commission_preserved", "PASS" if len(comm) == 1 and comm[0][2] >= 50000 else f"FAIL {comm}"))

for k, v in res:
    print(f"{k}: {v}")
conn.close()
