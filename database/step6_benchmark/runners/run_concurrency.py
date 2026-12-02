import csv
import json
import statistics
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import psycopg2

ROOT_DIR = Path(__file__).resolve().parent.parent
CONC_DIR = ROOT_DIR / "results" / "concurrency"


def worker_checkin(dbname: str, n_tx: int, host="127.0.0.1", port=54399, user="postgres"):
    conn = psycopg2.connect(host=host, port=port, dbname=dbname, user=user)
    conn.autocommit = False
    cur = conn.cursor()
    latencies = []
    ok = 0
    err = 0
    for _ in range(n_tx):
        t0 = time.perf_counter()
        try:
            cur.execute("SELECT * FROM fn_hoang_thuc_hien_checkin('HV17603', 'CN01', 'Gate-A', 'QR-01');")
            res = cur.fetchone()
            conn.commit()
            t1 = time.perf_counter()
            if res and res[0]:
                ok += 1
                latencies.append((t1 - t0) * 1000.0)
            else:
                err += 1
        except Exception:
            conn.rollback()
            err += 1
    cur.close()
    conn.close()
    return latencies, ok, err


def run_level(state: str, dbname: str, clients: int, tx_per_client: int):
    t_start = time.perf_counter()
    with ThreadPoolExecutor(max_workers=clients) as pool:
        futures = [pool.submit(worker_checkin, dbname, tx_per_client) for _ in range(clients)]
        all_lat = []
        total_ok = 0
        total_err = 0
        for f in futures:
            lats, ok, err = f.result()
            all_lat.extend(lats)
            total_ok += ok
            total_err += err
    elapsed = time.perf_counter() - t_start

    # Cleanup benchmark rows
    conn = psycopg2.connect(host="127.0.0.1", port=54399, dbname=dbname, user="postgres")
    cur = conn.cursor()
    cur.execute("DELETE FROM CHECK_IN WHERE MaCheckIn LIKE 'CI_BENCH_%';")
    conn.commit()
    cur.close()
    conn.close()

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

