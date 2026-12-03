"""
Independent Review Verification Script:
1. Extended Partition Safety (UPDATE MaCheckIn, DELETE, Direct Partition INSERT,
   Future Partition Creation, Out-of-range Default, FK/CHECK, Global ID parity).
2. Materialized View Staleness & CONCURRENTLY Refresh after INSERT/UPDATE/Cancel/DELETE.
3. DELETE latency on CHECK_IN across S0-S3.
"""
import json
import statistics
import time
from pathlib import Path
import psycopg2

OUT_FILE = Path(__file__).resolve().parents[2] / "step6_benchmark" / "results" / "S3_summary" / "independent_review_checks.json"


def dsn(dbname):
    return dict(host="127.0.0.1", port=54399, dbname=dbname, user="postgres")


def check_partition_safety():
    conn = psycopg2.connect(**dsn("fitnesslife_hoang_s2"))
    cur = conn.cursor()
    res = {}

    # 1. Global ID parity (0 missing, 0 extra)
    cur.execute("""
        SELECT
            (SELECT COUNT(*) FROM CHECK_IN),
            (SELECT COUNT(*) FROM CHECK_IN_GLOBAL_ID),
            (SELECT COUNT(*) FROM (SELECT MaCheckIn FROM CHECK_IN EXCEPT SELECT MaCheckIn FROM CHECK_IN_GLOBAL_ID) a),
            (SELECT COUNT(*) FROM (SELECT MaCheckIn FROM CHECK_IN_GLOBAL_ID EXCEPT SELECT MaCheckIn FROM CHECK_IN) b)
    """)
    ci_c, gid_c, missing, extra = cur.fetchone()
    res["global_id_parity"] = {
        "check_in_count": ci_c,
        "global_id_count": gid_c,
        "missing_in_global_id": missing,
        "extra_in_global_id": extra,
        "status": "PASS" if (ci_c == gid_c == 350000 and missing == 0 and extra == 0) else "FAIL",
    }

    # 2. UPDATE MaCheckIn
    cur.execute("INSERT INTO CHECK_IN (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, CuaKiemSoat, ThietBi) VALUES ('CI_REV_1', 'HV17603', 'CN01', '2026-11-10 10:00:00', 'G1', 'Q1');")
    cur.execute("UPDATE CHECK_IN SET MaCheckIn = 'CI_REV_1B' WHERE MaCheckIn = 'CI_REV_1';")
    cur.execute("SELECT COUNT(*) FROM CHECK_IN_GLOBAL_ID WHERE MaCheckIn = 'CI_REV_1';")
    old_cnt = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM CHECK_IN_GLOBAL_ID WHERE MaCheckIn = 'CI_REV_1B';")
    new_cnt = cur.fetchone()[0]
    res["update_macheckin"] = {"old_in_gid": old_cnt, "new_in_gid": new_cnt, "status": "PASS" if (old_cnt == 0 and new_cnt == 1) else "FAIL"}
    conn.rollback()

    # 3. DELETE & re-insert same MaCheckIn
    cur.execute("INSERT INTO CHECK_IN (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, CuaKiemSoat, ThietBi) VALUES ('CI_REV_DEL', 'HV17603', 'CN01', '2026-11-10 10:00:00', 'G1', 'Q1');")
    cur.execute("DELETE FROM CHECK_IN WHERE MaCheckIn = 'CI_REV_DEL';")
    cur.execute("SELECT COUNT(*) FROM CHECK_IN_GLOBAL_ID WHERE MaCheckIn = 'CI_REV_DEL';")
    del_gid = cur.fetchone()[0]
    cur.execute("INSERT INTO CHECK_IN (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, CuaKiemSoat, ThietBi) VALUES ('CI_REV_DEL', 'HV17603', 'CN01', '2026-12-01 10:00:00', 'G1', 'Q1');")
    res["delete_and_reinsert"] = {"gid_after_delete": del_gid, "status": "PASS" if del_gid == 0 else "FAIL"}
    conn.rollback()

    # 4. Direct partition INSERT duplicate check
    cur.execute("INSERT INTO check_in_2026_11 (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, CuaKiemSoat, ThietBi) VALUES ('CI_REV_DIR', 'HV17603', 'CN01', '2026-11-10 10:00:00', 'G1', 'Q1');")
    try:
        cur.execute("INSERT INTO check_in_2026_12 (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, CuaKiemSoat, ThietBi) VALUES ('CI_REV_DIR', 'HV17603', 'CN01', '2026-12-01 10:00:00', 'G1', 'Q1');")
        res["direct_partition_insert_dup"] = {"status": "FAIL"}
    except psycopg2.Error as e:
        res["direct_partition_insert_dup"] = {"status": "PASS" if e.pgcode == "23505" else "FAIL", "sqlstate": e.pgcode}
    conn.rollback()

    # 5. Create future partition & out-of-range default
    cur.execute("SELECT fn_hoang_tao_partition_checkin_thang(DATE '2027-04-01');")
    part_msg = cur.fetchone()[0]
    cur.execute("INSERT INTO CHECK_IN (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, CuaKiemSoat, ThietBi) VALUES ('CI_REV_OOR', 'HV17603', 'CN01', '2028-05-01 10:00:00', 'G1', 'Q1');")
    cur.execute("SELECT COUNT(*) FROM check_in_default WHERE MaCheckIn = 'CI_REV_OOR';")
    oor_cnt = cur.fetchone()[0]
    res["future_partition_and_default"] = {"part_msg": part_msg, "oor_in_default": oor_cnt, "status": "PASS" if oor_cnt == 1 else "FAIL"}
    conn.rollback()

    # 6. FK & CHECK constraint preserved on partitioned CHECK_IN
    fk_ok = False
    chk_ok = False
    try:
        cur.execute("INSERT INTO CHECK_IN (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, CuaKiemSoat, ThietBi) VALUES ('CI_REV_FK', 'HV_INVALID', 'CN01', '2026-11-10 10:00:00', 'G1', 'Q1');")
    except psycopg2.Error as e:
        fk_ok = (e.pgcode == "23503")
        conn.rollback()
    try:
        cur.execute("INSERT INTO CHECK_IN (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, ThoiGianRa, CuaKiemSoat, ThietBi) VALUES ('CI_REV_CHK', 'HV17603', 'CN01', '2026-11-10 10:00:00', '2026-11-10 09:00:00', 'G1', 'Q1');")
    except psycopg2.Error as e:
        chk_ok = (e.pgcode == "23514")
        conn.rollback()
    res["fk_and_check_preserved"] = {"fk_23503": fk_ok, "check_23514": chk_ok, "status": "PASS" if (fk_ok and chk_ok) else "FAIL"}

    # 7. TRUNCATE parent CHECK_IN (inside rollback) -> CHECK_IN_GLOBAL_ID becomes 0
    cur.execute("TRUNCATE TABLE CHECK_IN;")
    cur.execute("SELECT COUNT(*) FROM CHECK_IN_GLOBAL_ID;")
    trunc_gid = cur.fetchone()[0]
    conn.rollback()
    res["truncate_parent_sync"] = {"gid_after_truncate": trunc_gid, "status": "PASS" if trunc_gid == 0 else "FAIL"}

    # 8. DETACH & DROP partition safely (inside rollback) -> CHECK_IN_GLOBAL_ID stays in parity
    cur.execute("SELECT fn_hoang_detach_partition_checkin(DATE '2026-12-01');")
    detach_msg = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM CHECK_IN_GLOBAL_ID WHERE ThoiGianVao >= '2026-12-01' AND ThoiGianVao < '2027-01-01';")
    gid_after_detach = cur.fetchone()[0]
    conn.rollback()

    cur.execute("SELECT fn_hoang_drop_partition_checkin(DATE '2026-12-01');")
    drop_msg = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM CHECK_IN_GLOBAL_ID WHERE ThoiGianVao >= '2026-12-01' AND ThoiGianVao < '2027-01-01';")
    gid_after_drop = cur.fetchone()[0]
    conn.rollback()

    res["detach_and_drop_sync"] = {
        "detach_msg": detach_msg,
        "gid_after_detach": gid_after_detach,
        "drop_msg": drop_msg,
        "gid_after_drop": gid_after_drop,
        "status": "PASS" if (gid_after_detach == 0 and gid_after_drop == 0) else "FAIL",
    }

    conn.close()
    return res


def check_mv_lifecycle():
    conn = psycopg2.connect(**dsn("fitnesslife_hoang_s3"))
    cur = conn.cursor()

    # Baseline value for CN01 in 2026-11
    cur.execute("SELECT DoanhThuThucThu FROM mv_doanh_thu_thang_chinhanh WHERE Thang = '2026-11-01' AND MaChiNhanh = 'CN01' AND KenhLap = 'Online';")
    before_mv = float(cur.fetchone()[0])

    # Insert paid invoice in 2026-11
    cur.execute("INSERT INTO HOA_DON (MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, NgayLap, TongTien, GiamGia, ThanhTien, KenhLap, HinhThucThanhToan, TrangThai) VALUES ('HD_MV_REV', NULL, 'HV17603', 'CN01', '2026-11-15 12:00:00', 1000000, 0, 1000000, 'Online', 'VNPay', 'Đã thanh toán');")
    conn.commit()

    # Before refresh -> MV is stale
    cur.execute("SELECT DoanhThuThucThu FROM mv_doanh_thu_thang_chinhanh WHERE Thang = '2026-11-01' AND MaChiNhanh = 'CN01' AND KenhLap = 'Online';")
    stale_mv = float(cur.fetchone()[0])

    # Refresh CONCURRENTLY
    t0 = time.perf_counter()
    cur.execute("REFRESH MATERIALIZED VIEW CONCURRENTLY mv_doanh_thu_thang_chinhanh;")
    conn.commit()
    refresh_ms = round((time.perf_counter() - t0) * 1000.0, 3)

    cur.execute("SELECT DoanhThuThucThu FROM mv_doanh_thu_thang_chinhanh WHERE Thang = '2026-11-01' AND MaChiNhanh = 'CN01' AND KenhLap = 'Online';")
    after_insert_mv = float(cur.fetchone()[0])

    # Cancel invoice -> refresh -> verify rollback of revenue
    cur.execute("UPDATE HOA_DON SET TrangThai = 'Đã hủy', NgayHuy = CURRENT_TIMESTAMP, LyDoHuy = 'MV Review Test' WHERE MaHoaDon = 'HD_MV_REV';")
    conn.commit()
    cur.execute("REFRESH MATERIALIZED VIEW CONCURRENTLY mv_doanh_thu_thang_chinhanh;")
    conn.commit()
    cur.execute("SELECT DoanhThuThucThu FROM mv_doanh_thu_thang_chinhanh WHERE Thang = '2026-11-01' AND MaChiNhanh = 'CN01' AND KenhLap = 'Online';")
    after_cancel_mv = float(cur.fetchone()[0])

    # Cleanup test invoice
    cur.execute("DELETE FROM HOA_DON WHERE MaHoaDon = 'HD_MV_REV';")
    conn.commit()
    conn.close()

    return {
        "before_mv": before_mv,
        "stale_before_refresh": stale_mv == before_mv,
        "after_insert_refresh_mv": after_insert_mv,
        "delta_after_insert": after_insert_mv - before_mv,
        "after_cancel_refresh_mv": after_cancel_mv,
        "refresh_concurrently_ms": refresh_ms,
        "status": "PASS" if (stale_mv == before_mv and after_insert_mv == before_mv + 1000000 and after_cancel_mv == before_mv) else "FAIL",
    }


def check_delete_latency():
    out = {}
    for st, db in [("S0_baseline", "fitnesslife_hoang_s0"), ("S1_index", "fitnesslife_hoang_s1"), ("S2_partition", "fitnesslife_hoang_s2"), ("S3_summary", "fitnesslife_hoang_s3")]:
        conn = psycopg2.connect(**dsn(db))
        cur = conn.cursor()
        for i in range(50):
            cur.execute("INSERT INTO CHECK_IN (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, CuaKiemSoat, ThietBi) VALUES (%s, 'HV17603', 'CN01', CURRENT_TIMESTAMP, 'G-D', 'Q-D');", (f"CI_DEL_{i}",))
        conn.commit()
        lats = []
        for i in range(50):
            t0 = time.perf_counter()
            cur.execute("DELETE FROM CHECK_IN WHERE MaCheckIn = %s;", (f"CI_DEL_{i}",))
            conn.commit()
            lats.append((time.perf_counter() - t0) * 1000.0)
        conn.close()
        out[st] = {"median_ms": round(statistics.median(lats), 3), "mean_ms": round(statistics.mean(lats), 3)}
    return out


def main():
    res = {
        "partition_safety": check_partition_safety(),
        "materialized_view_lifecycle": check_mv_lifecycle(),
        "delete_checkin_latency": check_delete_latency(),
    }
    OUT_FILE.write_text(json.dumps(res, indent=2), encoding="utf-8")
    print(json.dumps(res, indent=2))


if __name__ == "__main__":
    main()

