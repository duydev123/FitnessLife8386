import argparse
import csv
import hashlib
import json
import os
import statistics
import time
from datetime import datetime
from pathlib import Path

import psycopg2

ROOT_DIR = Path(__file__).resolve().parent.parent
QUERIES_DIR = ROOT_DIR / "queries"
RESULTS_DIR = ROOT_DIR / "results"
PLANS_DIR = RESULTS_DIR / "execution_plans"


def load_query_sql(query_file: Path) -> str:
    lines = query_file.read_text(encoding="utf-8").splitlines()
    clean = [ln for ln in lines if not ln.strip().startswith("--")]
    return "\n".join(clean).strip().rstrip(";")


def result_fingerprint(rows) -> str:
    h = hashlib.sha256()
    for r in rows:
        h.update(repr(r).encode("utf-8"))
        h.update(b"\n")
    return h.hexdigest()[:16]


def run_state_benchmark(state: str, dbname: str, host: str, port: int, user: str, warmup: int, runs: int, use_s3: bool):
    state_dir = RESULTS_DIR / state
    state_dir.mkdir(parents=True, exist_ok=True)
    PLANS_DIR.mkdir(parents=True, exist_ok=True)

    conn = psycopg2.connect(host=host, port=port, dbname=dbname, user=user)
    conn.autocommit = False

    query_files = sorted(QUERIES_DIR.glob("Q*.sql"))
    if use_s3:
        # For S3, use optimized reporting queries for Q04, Q05, Q06, Q07 if present
        s3_dir = QUERIES_DIR / "s3_reporting"
        mapped = []
        for qf in query_files:
            s3_qf = s3_dir / qf.name
            mapped.append(s3_qf if s3_qf.exists() else qf)
        query_files = mapped

    summary_rows = []
    for qf in query_files:
        qid = qf.stem.split("_")[0]
        sql = load_query_sql(qf)
        is_write = (qid == "Q02")

        cur = conn.cursor()

        # 1. Result equivalence check (except Q02 which inserts a new ID each time)
        if not is_write:
            cur.execute(sql)
            res_rows = cur.fetchall()
            row_count = len(res_rows)
            fp = result_fingerprint(res_rows)
            conn.commit()
        else:
            cur.execute(sql)
            res_rows = cur.fetchall()
            row_count = len(res_rows)
            fp = "WRITE_TX_OK" if (res_rows and res_rows[0][0] is True) else "WRITE_TX_FAIL"
            conn.rollback()

        # 2. Warm-up runs
        explain_sql = f"EXPLAIN (ANALYZE, BUFFERS, SETTINGS, FORMAT JSON) {sql}"
        for _ in range(warmup):
            cur.execute(explain_sql)
            cur.fetchall()
            if is_write:
                conn.rollback()
            else:
                conn.commit()

        # 3. Measured runs
        exec_times = []
        plan_times = []
        last_plan_json = None
        for _ in range(runs):
            cur.execute(explain_sql)
            plan_data = cur.fetchone()[0][0]
            last_plan_json = plan_data
            exec_times.append(float(plan_data["Execution Time"]))
            plan_times.append(float(plan_data["Planning Time"]))
            if is_write:
                conn.rollback()
            else:
                conn.commit()

        # Save JSON plan
        (PLANS_DIR / f"{state}_{qid}.json").write_text(
            json.dumps(last_plan_json, indent=2, ensure_ascii=False), encoding="utf-8"
        )

        # Save Text plan
        cur.execute(f"EXPLAIN (ANALYZE, BUFFERS, SETTINGS) {sql}")
        text_plan = "\n".join(r[0] for r in cur.fetchall())
        if is_write:
            conn.rollback()
        else:
            conn.commit()
        (PLANS_DIR / f"{state}_{qid}.txt").write_text(text_plan, encoding="utf-8")

        root_plan = last_plan_json["Plan"]
        rec = {
            "state": state,
            "query_id": qid,
            "query_file": qf.name,
            "runs": runs,
            "warmup": warmup,
            "plan_time_mean_ms": round(statistics.mean(plan_times), 4),
            "exec_time_mean_ms": round(statistics.mean(exec_times), 4),
            "exec_time_median_ms": round(statistics.median(exec_times), 4),
            "exec_time_min_ms": round(min(exec_times), 4),
            "exec_time_max_ms": round(max(exec_times), 4),
            "exec_time_stddev_ms": round(statistics.stdev(exec_times) if len(exec_times) > 1 else 0.0, 4),
            "shared_hit_blocks": int(root_plan.get("Shared Hit Blocks", 0)),
            "shared_read_blocks": int(root_plan.get("Shared Read Blocks", 0)),
            "shared_dirtied_blocks": int(root_plan.get("Shared Dirtied Blocks", 0)),
            "shared_written_blocks": int(root_plan.get("Shared Written Blocks", 0)),
            "temp_read_blocks": int(root_plan.get("Temp Read Blocks", 0)),
            "temp_written_blocks": int(root_plan.get("Temp Written Blocks", 0)),
            "actual_rows": int(root_plan.get("Actual Rows", 0)),
            "plan_rows": int(root_plan.get("Plan Rows", 0)),
            "node_type": root_plan.get("Node Type", ""),
            "result_rows": row_count,
            "result_fingerprint": fp,
            "timestamp": datetime.now().isoformat(timespec="seconds"),
        }
        summary_rows.append(rec)
        print(
            f"[{state}] {qid}: median={rec['exec_time_median_ms']:.3f} ms, "
            f"mean={rec['exec_time_mean_ms']:.3f} ms, "
            f"hit={rec['shared_hit_blocks']}, read={rec['shared_read_blocks']}, "
            f"rows={rec['result_rows']}, fp={rec['result_fingerprint']}"
        )

        # 4. For Q02, also measure 100 real committed transactions end-to-end
        if is_write:
            tx_latencies = []
            for _ in range(100):
                t0 = time.perf_counter()
                cur.execute(sql)
                _ = cur.fetchall()
                conn.commit()
                t1 = time.perf_counter()
                tx_latencies.append((t1 - t0) * 1000.0)
            # Clean up benchmark inserts so dataset stays identical
            cur.execute("DELETE FROM CHECK_IN WHERE MaCheckIn LIKE 'CI_BENCH_%';")
            conn.commit()
            tx_sorted = sorted(tx_latencies)
            p95_idx = int(0.95 * len(tx_sorted)) - 1
            tx_stats = {
                "state": state,
                "samples": len(tx_sorted),
                "median_ms": round(statistics.median(tx_sorted), 4),
                "mean_ms": round(statistics.mean(tx_sorted), 4),
                "p95_ms": round(tx_sorted[p95_idx], 4),
                "min_ms": round(min(tx_sorted), 4),
                "max_ms": round(max(tx_sorted), 4),
            }
            (state_dir / "q02_commit_latency.json").write_text(
                json.dumps(tx_stats, indent=2), encoding="utf-8"
            )
            print(
                f"[{state}] Q02 Committed TX (n=100): median={tx_stats['median_ms']:.3f} ms, "
                f"p95={tx_stats['p95_ms']:.3f} ms, max={tx_stats['max_ms']:.3f} ms"
            )

        cur.close()

    conn.close()

    # Save per-state JSON
    (state_dir / "metrics.json").write_text(
        json.dumps(summary_rows, indent=2, ensure_ascii=False), encoding="utf-8"
    )

    # Update combined benchmark_summary.csv
    csv_path = RESULTS_DIR / "benchmark_summary.csv"
    existing = []
    if csv_path.exists():
        with csv_path.open("r", encoding="utf-8", newline="") as f:
            existing = [r for r in csv.DictReader(f) if r["state"] != state]
    fieldnames = list(summary_rows[0].keys())
    with csv_path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for r in existing:
            writer.writerow(r)
        for r in summary_rows:
            writer.writerow(r)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--state", required=True)
    parser.add_argument("--dbname", required=True)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=54399)
    parser.add_argument("--user", default="postgres")
    parser.add_argument("--warmup", type=int, default=3)
    parser.add_argument("--runs", type=int, default=10)
    parser.add_argument("--use-s3", action="store_true")
    args = parser.parse_args()
    run_state_benchmark(args.state, args.dbname, args.host, args.port, args.user, args.warmup, args.runs, args.use_s3)


if __name__ == "__main__":
    main()

