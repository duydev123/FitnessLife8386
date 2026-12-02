import csv
import json
import statistics
import time
from pathlib import Path
import psycopg2

ROOT_DIR = Path(__file__).resolve().parent.parent
WRITE_DIR = ROOT_DIR / "results" / "write_performance"

STATES = [
    ("S0_baseline", "fitnesslife_hoang_s0"),
    ("S1_index", "fitnesslife_hoang_s1"),
    ("S2_partition", "fitnesslife_hoang_s2"),
    ("S3_summary", "fitnesslife_hoang_s3"),
]


def measure_writes(state: str, dbname: str, host="127.0.0.1", port=54399, user="postgres"):
    conn = psycopg2.connect(host=host, port=port, dbname=dbname, user=user)
    cur = conn.cursor()

    # 1. Single INSERT CHECK_IN (50 iterations)
    ci_lats = []
    for i in range(50):
        t0 = time.perf_counter()
        cur.execute(
            "INSERT INTO CHECK_IN (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, CuaKiemSoat, ThietBi) "
            "VALUES (%s, 'HV17603', 'CN01', CURRENT_TIMESTAMP, 'Gate-W', 'QR-W');",
            (f"CI_W_{i}",),
        )
        conn.commit()
        ci_lats.append((time.perf_counter() - t0) * 1000.0)
    cur.execute("DELETE FROM CHECK_IN WHERE MaCheckIn LIKE 'CI_W_%';")
    conn.commit()

    cur.execute("SELECT MaGoi FROM GOI_DICH_VU LIMIT 1;")
    valid_magoi = cur.fetchone()[0]

    # 2. INSERT HOA_DON + CHI_TIET_DICH_VU + UPDATE TrangThai = 'Đã thanh toán' (30 iterations)
    hd_lats = []
    for i in range(30):
        ma_hd = f"HD_W_{i}"
        t0 = time.perf_counter()
        cur.execute(
            "INSERT INTO HOA_DON (MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, KenhLap, HinhThucThanhToan, TrangThai) "
            "VALUES (%s, NULL, 'HV17603', 'CN01', 'Online', 'VNPay', 'Chưa thanh toán');",
            (ma_hd,),
        )
        cur.execute(
            "INSERT INTO CHI_TIET_DICH_VU (MaHoaDon, MaGoi, SoLuong, DonGia) VALUES (%s, %s, 1, 500000);",
            (ma_hd, valid_magoi),
        )
        cur.execute("UPDATE HOA_DON SET TrangThai = 'Đã thanh toán' WHERE MaHoaDon = %s;", (ma_hd,))
        conn.commit()
        hd_lats.append((time.perf_counter() - t0) * 1000.0)

    # Cleanup HOA_DON test rows (cancel first or delete details then delete HOA_DON)
    for i in range(30):
        ma_hd = f"HD_W_{i}"
        cur.execute(
            "UPDATE HOA_DON SET TrangThai = 'Đã hủy', NgayHuy = CURRENT_TIMESTAMP, LyDoHuy = 'Write benchmark cleanup' WHERE MaHoaDon = %s;",
            (ma_hd,),
        )
        cur.execute("DELETE FROM CHI_TIET_DICH_VU WHERE MaHoaDon = %s;", (ma_hd,))
        cur.execute("DELETE FROM HOA_DON WHERE MaHoaDon = %s;", (ma_hd,))
    conn.commit()

    cur.close()
    conn.close()

    res = [
        {
            "state": state,
            "operation": "INSERT CHECK_IN (single)",
            "samples": len(ci_lats),
            "median_ms": round(statistics.median(ci_lats), 3),
            "mean_ms": round(statistics.mean(ci_lats), 3),
        },
        {
            "state": state,
            "operation": "INSERT+PAY HOA_DON (with triggers)",
            "samples": len(hd_lats),
            "median_ms": round(statistics.median(hd_lats), 3),
            "mean_ms": round(statistics.mean(hd_lats), 3),
        },
    ]
    for r in res:
        print(f"[{state}] {r['operation']}: median={r['median_ms']} ms, mean={r['mean_ms']} ms")
    return res


def main():
    WRITE_DIR.mkdir(parents=True, exist_ok=True)
    all_rows = []
    for state, dbname in STATES:
        all_rows.extend(measure_writes(state, dbname))

    (WRITE_DIR / "write_summary.json").write_text(json.dumps(all_rows, indent=2), encoding="utf-8")
    with (WRITE_DIR / "write_summary.csv").open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(all_rows[0].keys()))
        writer.writeheader()
        writer.writerows(all_rows)


if __name__ == "__main__":
    main()
