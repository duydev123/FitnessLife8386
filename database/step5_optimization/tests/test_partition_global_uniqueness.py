"""
Kiểm thử bảo toàn tính duy nhất toàn cục của MaCheckIn trên bảng partitioned CHECK_IN (S2/S3):
1. INSERT trùng MaCheckIn trên 2 partition khác nhau (2026-11 vs 2026-12) -> từ chối (SQLSTATE 23505)
2. Concurrent INSERT trùng MaCheckIn từ 2 session (COMMIT & ROLLBACK)
3. UPDATE ThoiGianVao di chuyển dòng sang partition khác -> thành công & giữ tính duy nhất
4. ROLLBACK INSERT -> không để lại bản ghi mồ côi trong CHECK_IN_GLOBAL_ID
"""
import json
import threading
import time
from pathlib import Path
import psycopg2

OUT_PATH = Path(__file__).resolve().parents[2] / "step6_benchmark" / "results" / "S2_partition" / "partition_global_uniqueness_test.json"


def main():
    dsn = dict(host="127.0.0.1", port=54399, dbname="fitnesslife_hoang_s2", user="postgres")
    results = []

    conn = psycopg2.connect(**dsn)
    cur = conn.cursor()
    cur.execute("DELETE FROM CHECK_IN WHERE MaCheckIn LIKE 'CI_GUT_%';")
    conn.commit()

    # Test 1: Duplicate MaCheckIn across 2 different partitions (2026-11 vs 2026-12)
    cur.execute(
        "INSERT INTO CHECK_IN (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, CuaKiemSoat, ThietBi) "
        "VALUES ('CI_GUT_01', 'HV17603', 'CN01', TIMESTAMP '2026-11-15 10:00:00', 'Gate-1', 'QR-1');"
    )
    conn.commit()
    try:
        cur.execute(
            "INSERT INTO CHECK_IN (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, CuaKiemSoat, ThietBi) "
            "VALUES ('CI_GUT_01', 'HV17603', 'CN01', TIMESTAMP '2026-12-01 10:00:00', 'Gate-1', 'QR-1');"
        )
        conn.commit()
        results.append({"test": "1_cross_partition_duplicate", "status": "FAIL"})
    except psycopg2.Error as e:
        conn.rollback()
        results.append({
            "test": "1_cross_partition_duplicate",
            "status": "PASS" if e.pgcode == "23505" else "FAIL",
            "sqlstate": e.pgcode,
        })

    # Test 2A: Concurrent INSERT same MaCheckIn (2026-11 vs 2026-12), Session A COMMIT -> B rejected 23505
    ca = psycopg2.connect(**dsn)
    cb = psycopg2.connect(**dsn)
    ca.cursor().execute(
        "INSERT INTO CHECK_IN (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, CuaKiemSoat, ThietBi) "
        "VALUES ('CI_GUT_CONC_A', 'HV17603', 'CN01', TIMESTAMP '2026-11-20 10:00:00', 'Gate-1', 'QR-1');"
    )
    b_res = {}

    def run_b():
        try:
            cb.cursor().execute(
                "INSERT INTO CHECK_IN (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, CuaKiemSoat, ThietBi) "
                "VALUES ('CI_GUT_CONC_A', 'HV17603', 'CN02', TIMESTAMP '2026-12-02 10:00:00', 'Gate-2', 'QR-2');"
            )
            cb.commit()
            b_res["status"] = "COMMITTED"
            b_res["sqlstate"] = "00000"
        except psycopg2.Error as e:
            cb.rollback()
            b_res["status"] = "REJECTED"
            b_res["sqlstate"] = e.pgcode

    tb = threading.Thread(target=run_b)
    tb.start()
    time.sleep(0.25)
    ca.commit()
    tb.join(timeout=5)
    results.append({
        "test": "2A_concurrent_insert_commit",
        "status": "PASS" if b_res.get("sqlstate") == "23505" else "FAIL",
        **b_res,
    })

    # Test 2B: Concurrent INSERT same MaCheckIn, Session A ROLLBACK -> B succeeds
    ca.cursor().execute(
        "INSERT INTO CHECK_IN (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, CuaKiemSoat, ThietBi) "
        "VALUES ('CI_GUT_CONC_B', 'HV17603', 'CN01', TIMESTAMP '2026-11-21 10:00:00', 'Gate-1', 'QR-1');"
    )
    b2_res = {}

    def run_b2():
        try:
            cb.cursor().execute(
                "INSERT INTO CHECK_IN (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, CuaKiemSoat, ThietBi) "
                "VALUES ('CI_GUT_CONC_B', 'HV17603', 'CN02', TIMESTAMP '2026-12-02 11:00:00', 'Gate-2', 'QR-2');"
            )
            cb.commit()
            b2_res["status"] = "COMMITTED"
            b2_res["sqlstate"] = "00000"
        except psycopg2.Error as e:
            cb.rollback()
            b2_res["status"] = "REJECTED"
            b2_res["sqlstate"] = e.pgcode

    tb2 = threading.Thread(target=run_b2)
    tb2.start()
    time.sleep(0.25)
    ca.rollback()
    tb2.join(timeout=5)
    results.append({
        "test": "2B_concurrent_insert_rollback",
        "status": "PASS" if b2_res.get("status") == "COMMITTED" else "FAIL",
        **b2_res,
    })
    ca.close()
    cb.close()

    # Test 3: UPDATE ThoiGianVao moving row from 2026-11 to 2026-12
    cur.execute(
        "UPDATE CHECK_IN SET ThoiGianVao = TIMESTAMP '2026-12-02 15:00:00' "
        "WHERE MaCheckIn = 'CI_GUT_01' AND ThoiGianVao = TIMESTAMP '2026-11-15 10:00:00';"
    )
    conn.commit()
    cur.execute("SELECT COUNT(*) FROM check_in_2026_12 WHERE MaCheckIn = 'CI_GUT_01';")
    in_dec = cur.fetchone()[0]
    cur.execute("SELECT ThoiGianVao FROM CHECK_IN_GLOBAL_ID WHERE MaCheckIn = 'CI_GUT_01';")
    gid_ts = str(cur.fetchone()[0])
    results.append({
        "test": "3_update_cross_partition_move",
        "status": "PASS" if in_dec == 1 and gid_ts.startswith("2026-12-02") else "FAIL",
        "in_dec_partition": in_dec,
        "global_id_ts": gid_ts,
    })

    # Test 4: ROLLBACK INSERT leaves global_id clean
    cur.execute(
        "INSERT INTO CHECK_IN (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, CuaKiemSoat, ThietBi) "
        "VALUES ('CI_GUT_RB', 'HV17603', 'CN01', TIMESTAMP '2026-11-22 10:00:00', 'Gate-1', 'QR-1');"
    )
    conn.rollback()
    cur.execute("SELECT COUNT(*) FROM CHECK_IN_GLOBAL_ID WHERE MaCheckIn = 'CI_GUT_RB';")
    rb_cnt = cur.fetchone()[0]
    results.append({
        "test": "4_rollback_clean_global_id",
        "status": "PASS" if rb_cnt == 0 else "FAIL",
        "global_id_count": rb_cnt,
    })

    # Cleanup
    cur.execute("DELETE FROM CHECK_IN WHERE MaCheckIn LIKE 'CI_GUT_%';")
    conn.commit()
    cur.close()
    conn.close()

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()

