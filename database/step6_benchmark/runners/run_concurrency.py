import csv
import json
import os
import statistics
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from pathlib import Path
import psycopg2

ROOT_DIR = Path(__file__).resolve().parent.parent
CONC_DIR = ROOT_DIR / "results" / "concurrency"


def _connect(dbname: str):
    return psycopg2.connect(
        host=os.environ.get("PGHOST", "127.0.0.1"),
        port=int(os.environ.get("PGPORT", "5434")),
        dbname=dbname,
        user=os.environ.get("PGUSER", "fitnesslife"),
        password=os.environ.get("PGPASSWORD", ""),
    )


def _fetch_eligible_members(dbname: str, limit: int) -> list[tuple[str, str]]:
    """Fetch eligible active members without open sessions for official sp_checkin."""
    conn = _connect(dbname)
    cur = conn.cursor()
    cur.execute(
        """
        SELECT DISTINCT dkg.MaHoiVien, 'CN01'::varchar
        FROM public.DANG_KY_GOI dkg
        JOIN public.GOI_DICH_VU g ON g.MaGoi = dkg.MaGoi
        WHERE dkg.TrangThai = 'Đang hiệu lực'
          AND g.PhanLoaiDichVu IN ('Gym', 'Yoga', 'PT 1-1')
          AND CURRENT_DATE BETWEEN dkg.NgayBatDau AND dkg.NgayKetThuc
          AND NOT EXISTS (
              SELECT 1 FROM public.CHECK_IN_ACTIVE cia WHERE cia.MaHoiVien = dkg.MaHoiVien
          )
        ORDER BY dkg.MaHoiVien
        LIMIT %s
        """,
        (limit,),
    )
    rows = cur.fetchall()
    cur.close()
    conn.close()
    return [(r[0], r[1]) for r in rows]


def worker_checkin(
    dbname: str,
    member_id: str,
    branch_id: str,
    n_tx: int,
):
    """Execute official sp_checkin + sp_checkout transactions under concurrency."""
    conn = _connect(dbname)
    conn.autocommit = False
    cur = conn.cursor()
    latencies = []
    ok = 0
    err = 0
    base_ts = datetime.now().replace(hour=10, minute=0, second=0, microsecond=0)
    for i in range(n_tx):
        ts_in = base_ts + timedelta(seconds=i * 2)
        ts_out = ts_in + timedelta(seconds=1)
        t0 = time.perf_counter()
        try:
            cur.execute(
                "CALL public.sp_checkin(%s, %s, 'Gate-A', 'QR-01', %s, NULL, NULL, NULL, NULL);",
                (member_id, branch_id, ts_in),
            )
            res = cur.fetchone()
            if res and res[0]:
                cur.execute(
                    "CALL public.sp_checkout(%s, %s, NULL, NULL, NULL, NULL);",
                    (member_id, ts_out),
                )
                conn.commit()
                t1 = time.perf_counter()
                ok += 1
                latencies.append((t1 - t0) * 1000.0)
            else:
                conn.rollback()
                err += 1
        except Exception:
            conn.rollback()
            err += 1
    cur.close()
    conn.close()
    return latencies, ok, err


def run_level(state: str, dbname: str, clients: int, tx_per_client: int):
    members = _fetch_eligible_members(dbname, clients)
    if len(members) < clients:
        raise RuntimeError(f"Need {clients} eligible members without open check-in, found {len(members)}")

    t_start = time.perf_counter()
    with ThreadPoolExecutor(max_workers=clients) as pool:
        futures = [
            pool.submit(worker_checkin, dbname, members[i][0], members[i][1], tx_per_client)
            for i in range(clients)
        ]
        all_lat = []
        total_ok = 0
        total_err = 0
        for f in futures:
            lats, ok, err = f.result()
            all_lat.extend(lats)
            total_ok += ok
            total_err += err
    elapsed = time.perf_counter() - t_start

    all_lat.sort()
    n = len(all_lat)
    p95 = all_lat[max(0, int(0.95 * n) - 1)] if n else 0.0
    p99 = all_lat[max(0, int(0.99 * n) - 1)] if n else 0.0
    total_tx = total_ok + total_err
    rec = {
        "state": state,
        "clients": clients,
        "total_tx": total_tx,
        "successful_tx": total_ok,
        "failed_tx": total_err,
        "error_rate_pct": round((total_err / total_tx) * 100, 2) if total_tx else 0.0,
        "elapsed_s": round(elapsed, 3),
        "tps": round(total_ok / elapsed, 2) if elapsed > 0 else 0.0,
        "median_ms": round(statistics.median(all_lat), 3) if n else 0.0,
        "p95_ms": round(p95, 3),
        "p99_ms": round(p99, 3),
    }
    print(f"[{state}] clients={clients:>2} | TPS={rec['tps']:>7.2f} | median={rec['median_ms']:>6.2f} ms | p95={rec['p95_ms']:>6.2f} ms | err={rec['error_rate_pct']}%")
    return rec


def main():
    CONC_DIR.mkdir(parents=True, exist_ok=True)
    results = []
    levels = [(1, 100), (5, 60), (10, 40), (20, 30), (50, 20)]
    for state, dbname in [("S0_baseline", "fitnesslife_hoang_s0"), ("S2_partition", "fitnesslife_hoang_s2")]:
        for clients, tx_per_client in levels:
            results.append(run_level(state, dbname, clients, tx_per_client))

    (CONC_DIR / "concurrency_summary.json").write_text(json.dumps(results, indent=2), encoding="utf-8")
    with (CONC_DIR / "concurrency_summary.csv").open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(results[0].keys()))
        writer.writeheader()
        writer.writerows(results)


if __name__ == "__main__":
    main()
