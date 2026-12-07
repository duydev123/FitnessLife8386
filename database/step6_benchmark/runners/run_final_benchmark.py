import csv
import hashlib
import json
import os
import platform
import statistics
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import psycopg2

ROOT_DIR = Path(__file__).resolve().parent.parent
QUERIES_DIR = ROOT_DIR / "queries"
FINAL_RESULTS = ROOT_DIR / "results" / "final"
FINAL_CHARTS = ROOT_DIR / "charts" / "final"

STAGES = [
    ("S0", "fitnesslife_bench_s0", False),
    ("S1", "fitnesslife_bench_s1", False),
    ("S2", "fitnesslife_bench_s2", False),
    ("S3", "fitnesslife_bench_s3", True),
]

OFFICIAL_Q02_SQL = "CALL public.sp_checkin('HV32338', 'CN01', 'Gate-A', 'QR-01', (CURRENT_DATE::timestamp + INTERVAL '10 hours')::timestamp, NULL, NULL, NULL, NULL)"
OFFICIAL_Q05_SQL = """
SELECT
    cn.MaChiNhanh,
    cn.TenChiNhanh,
    COUNT(DISTINCT ci.MaHoiVien) AS SoHoiVienDangHienDien,
    cn.SucChua AS SucChuaToiDa,
    ROUND((COUNT(DISTINCT ci.MaHoiVien)::numeric / cn.SucChua) * 100, 2) AS TyLeLapDayPhanTram
FROM public.CHI_NHANH cn
LEFT JOIN public.CHECK_IN ci
  ON ci.MaChiNhanh = cn.MaChiNhanh
 AND ci.ThoiGianVao >= TIMESTAMP '2026-11-15 00:00:00'
 AND ci.ThoiGianVao <= TIMESTAMP '2026-11-15 18:00:00'
 AND (ci.ThoiGianRa IS NULL OR ci.ThoiGianRa > TIMESTAMP '2026-11-15 18:00:00')
GROUP BY cn.MaChiNhanh, cn.TenChiNhanh, cn.SucChua
ORDER BY TyLeLapDayPhanTram DESC, cn.MaChiNhanh
""".strip()


def connect(dbname: str, autocommit: bool = False):
    c = psycopg2.connect(
        host=os.environ.get("PGHOST", "127.0.0.1"),
        port=int(os.environ.get("PGPORT", "5434")),
        dbname=dbname,
        user=os.environ.get("PGUSER", "fitnesslife"),
        password=os.environ.get("PGPASSWORD", ""),
    )
    c.autocommit = autocommit
    return c


def load_query_sql(qf: Path) -> str:
    lines = qf.read_text(encoding="utf-8").splitlines()
    return "\n".join(ln for ln in lines if not ln.strip().startswith("--")).strip().rstrip(";")


def fingerprint(rows) -> str:
    h = hashlib.sha256()
    for r in rows:
        h.update(repr(r).encode("utf-8") + b"\n")
    return h.hexdigest()[:16]


def ensure_dirs():
    for sub in [
        "environment", "dataset", "query-performance",
        "execution-plans", "storage", "write-performance",
        "concurrency", "integrity",
    ]:
        (FINAL_RESULTS / sub).mkdir(parents=True, exist_ok=True)
    FINAL_CHARTS.mkdir(parents=True, exist_ok=True)


def collect_environment():
    c = connect("fitnesslife_bench_s0", autocommit=True)
    cur = c.cursor()
    settings = {}
    for p in ["server_version", "shared_buffers", "work_mem", "effective_cache_size", "max_connections", "timezone", "server_encoding"]:
        cur.execute(f"SHOW {p};")
        settings[p] = cur.fetchone()[0]
    c.close()
    env_info = {
        "captured_at": datetime.now().isoformat(),
        "os": platform.platform(),
        "cpu_count": os.cpu_count(),
        "postgres": settings,
    }
    (FINAL_RESULTS / "environment" / "environment.json").write_text(json.dumps(env_info, indent=2, ensure_ascii=False), encoding="utf-8")
    return env_info


def collect_dataset_equivalence():
    rows_out = []
    for stage, db, _ in STAGES:
        c = connect(db, autocommit=True)
        cur = c.cursor()
        counts = {}
        for tbl in ["HOI_VIEN", "HOA_DON", "DANG_KY_GOI", "CHECK_IN", "LICH_HEN_PT", "TON_KHO", "DICH_VU_CHI_NHANH"]:
            cur.execute(f"SELECT COUNT(*) FROM public.{tbl};")
            counts[tbl] = cur.fetchone()[0]
        cur.execute("SELECT MaHoiVien, DiemTichLuy FROM public.HOI_VIEN ORDER BY MaHoiVien LIMIT 200;")
        hv_fp = fingerprint(cur.fetchall())
        cur.execute("SELECT MaHoaDon, ThanhTien FROM public.HOA_DON ORDER BY MaHoaDon LIMIT 200;")
        hd_fp = fingerprint(cur.fetchall())
        c.close()
        rows_out.append({"stage": stage, **counts, "hv_fp": hv_fp, "hd_fp": hd_fp})
    (FINAL_RESULTS / "dataset" / "dataset_equivalence.json").write_text(json.dumps(rows_out, indent=2), encoding="utf-8")
    return rows_out


def run_query_benchmarks(warmup: int = 3, runs: int = 30):
    all_summary = []
    raw_runs = []
    fp_by_qid = {}
    for stage, db, use_s3 in STAGES:
        c = connect(db, autocommit=False)
        cur = c.cursor()
        qfiles = sorted(QUERIES_DIR.glob("Q*.sql"))
        for qf in qfiles:
            qid = qf.stem.split("_")[0]
            if qid == "Q02":
                sql = OFFICIAL_Q02_SQL
                is_write = True
            elif qid == "Q05":
                sql = OFFICIAL_Q05_SQL
                is_write = False
            else:
                s3_qf = QUERIES_DIR / "s3_reporting" / qf.name
                chosen = s3_qf if (use_s3 and s3_qf.exists()) else qf
                sql = load_query_sql(chosen)
                is_write = False

            if not is_write:
                cur.execute(sql)
                res_rows = cur.fetchall()
                fp = fingerprint(res_rows)
                row_count = len(res_rows)
                c.commit()
                fp_by_qid.setdefault(qid, {})[stage] = (row_count, fp)
            else:
                cur.execute(sql)
                r0 = cur.fetchone()
                fp = "WRITE_OK" if (r0 and r0[0] is True) else "WRITE_FAIL"
                row_count = 1
                c.rollback()

            # Q02 CALL cannot use EXPLAIN ANALYZE directly in PG; measure client+server round-trip inside rolled-back tx
            exec_times = []
            plan_times = []
            last_plan_json = None
            last_plan_txt = ""

            if not is_write:
                ex_json = f"EXPLAIN (ANALYZE, BUFFERS, SETTINGS, FORMAT JSON) {sql}"
                for _ in range(warmup):
                    cur.execute(ex_json)
                    cur.fetchall()
                    c.commit()
                for r_idx in range(1, runs + 1):
                    cur.execute(ex_json)
                    pdata = cur.fetchone()[0][0]
                    c.commit()
                    last_plan_json = pdata
                    et = float(pdata["Execution Time"])
                    pt = float(pdata["Planning Time"])
                    exec_times.append(et)
                    plan_times.append(pt)
                    raw_runs.append({"stage": stage, "query_id": qid, "run": r_idx, "plan_ms": pt, "exec_ms": et})
                cur.execute(f"EXPLAIN (ANALYZE, BUFFERS, SETTINGS) {sql}")
                last_plan_txt = "\n".join(r[0] for r in cur.fetchall())
                c.commit()
                (FINAL_RESULTS / "execution-plans" / f"{stage}_{qid}.json").write_text(json.dumps(last_plan_json, indent=2), encoding="utf-8")
                (FINAL_RESULTS / "execution-plans" / f"{stage}_{qid}.txt").write_text(last_plan_txt, encoding="utf-8")
                rp = last_plan_json["Plan"]
                hits = rp.get("Shared Hit Blocks", 0)
                reads = rp.get("Shared Read Blocks", 0)
                node_type = rp.get("Node Type", "")
            else:
                for _ in range(warmup):
                    cur.execute(sql)
                    cur.fetchall()
                    c.rollback()
                for r_idx in range(1, runs + 1):
                    t0 = time.perf_counter()
                    cur.execute(sql)
                    cur.fetchall()
                    t1 = time.perf_counter()
                    c.rollback()
                    et = (t1 - t0) * 1000.0
                    exec_times.append(et)
                    plan_times.append(0.0)
                    raw_runs.append({"stage": stage, "query_id": qid, "run": r_idx, "plan_ms": 0.0, "exec_ms": round(et, 4)})
                hits, reads, node_type = 0, 0, "CALL sp_checkin (rolled back)"

            sorted_et = sorted(exec_times)
            p95 = sorted_et[max(0, int(0.95 * len(sorted_et)) - 1)]
            all_summary.append({
                "stage": stage,
                "query_id": qid,
                "runs": runs,
                "row_count": row_count,
                "fingerprint": fp,
                "plan_median_ms": round(statistics.median(plan_times), 4),
                "exec_median_ms": round(statistics.median(exec_times), 4),
                "exec_mean_ms": round(statistics.mean(exec_times), 4),
                "exec_min_ms": round(min(exec_times), 4),
                "exec_max_ms": round(max(exec_times), 4),
                "exec_stdev_ms": round(statistics.stdev(exec_times), 4) if len(exec_times) > 1 else 0.0,
                "exec_p95_ms": round(p95, 4),
                "shared_hit_blocks": hits,
                "shared_read_blocks": reads,
                "root_node": node_type,
            })
        c.close()

    with (FINAL_RESULTS / "query-performance" / "query_summary.csv").open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(all_summary[0].keys()))
        w.writeheader()
        w.writerows(all_summary)
    (FINAL_RESULTS / "query-performance" / "query_summary.json").write_text(json.dumps(all_summary, indent=2), encoding="utf-8")
    (FINAL_RESULTS / "query-performance" / "fingerprint_equivalence.json").write_text(json.dumps(fp_by_qid, indent=2), encoding="utf-8")
    with (FINAL_RESULTS / "query-performance" / "raw_runs.csv").open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(raw_runs[0].keys()))
        w.writeheader()
        w.writerows(raw_runs)
    return all_summary


def run_storage_benchmark():
    rows = []
    for stage, db, has_mv in STAGES:
        c = connect(db, autocommit=True)
        cur = c.cursor()
        cur.execute("SELECT pg_database_size(current_database());")
        db_bytes = cur.fetchone()[0]
        cur.execute("""
            SELECT
                COALESCE(SUM(pg_table_size(c.oid)), 0) AS data_bytes,
                COALESCE(SUM(pg_indexes_size(c.oid)), 0) AS index_bytes
            FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE n.nspname = 'public' AND c.relkind = 'r';
        """)
        data_b, idx_b = cur.fetchone()
        cur.execute("""
            SELECT COALESCE(SUM(pg_total_relation_size(c.oid)), 0)
            FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE n.nspname = 'public' AND c.relname IN ('check_in_active', 'check_in_global_id');
        """)
        reg_b = cur.fetchone()[0]
        mv_b = 0
        mv_refresh_std_ms = 0.0
        mv_refresh_conc_ms = 0.0
        if has_mv:
            cur.execute("""
                SELECT COALESCE(SUM(pg_total_relation_size(c.oid)), 0)
                FROM pg_class c
                JOIN pg_namespace n ON n.oid = c.relnamespace
                WHERE n.nspname = 'public' AND c.relkind = 'm';
            """)
            mv_b = cur.fetchone()[0]
            t0 = time.perf_counter()
            cur.execute("REFRESH MATERIALIZED VIEW public.mv_thong_ke_checkin_thang;")
            cur.execute("REFRESH MATERIALIZED VIEW public.mv_doanh_thu_thang_chinhanh;")
            mv_refresh_std_ms = round((time.perf_counter() - t0) * 1000.0, 2)
            t1 = time.perf_counter()
            cur.execute("REFRESH MATERIALIZED VIEW CONCURRENTLY public.mv_thong_ke_checkin_thang;")
            cur.execute("REFRESH MATERIALIZED VIEW CONCURRENTLY public.mv_doanh_thu_thang_chinhanh;")
            mv_refresh_conc_ms = round((time.perf_counter() - t1) * 1000.0, 2)
        c.close()
        rows.append({
            "stage": stage,
            "data_mb": round(float(data_b) / (1024 * 1024), 2),
            "index_mb": round(float(idx_b) / (1024 * 1024), 2),
            "registry_mb": round(float(reg_b) / (1024 * 1024), 2),
            "mv_mb": round(float(mv_b) / (1024 * 1024), 2),
            "total_db_mb": round(float(db_bytes) / (1024 * 1024), 2),
            "mv_refresh_std_ms": mv_refresh_std_ms,
            "mv_refresh_conc_ms": mv_refresh_conc_ms,
        })
    s0_tot = rows[0]["total_db_mb"]
    for r in rows:
        r["overhead_mb"] = round(r["total_db_mb"] - s0_tot, 2)
    with (FINAL_RESULTS / "storage" / "storage_summary.csv").open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)
    (FINAL_RESULTS / "storage" / "storage_summary.json").write_text(json.dumps(rows, indent=2, default=float), encoding="utf-8")
    return rows


def run_write_benchmark(runs: int = 30):
    rows = []
    for stage, db, _ in STAGES:
        c = connect(db, autocommit=False)
        cur = c.cursor()
        # 1. Check-in + Check-out pair (rolled back cleanly each run)
        ci_lats = []
        for _ in range(3):
            cur.execute(OFFICIAL_Q02_SQL)
            cur.fetchall()
            cur.execute("CALL public.sp_checkout('HV32338', (CURRENT_DATE::timestamp + INTERVAL '11 hours')::timestamp, NULL, NULL, NULL, NULL);")
            cur.fetchall()
            c.rollback()
        for _ in range(runs):
            t0 = time.perf_counter()
            cur.execute(OFFICIAL_Q02_SQL)
            cur.fetchall()
            cur.execute("CALL public.sp_checkout('HV32338', (CURRENT_DATE::timestamp + INTERVAL '11 hours')::timestamp, NULL, NULL, NULL, NULL);")
            cur.fetchall()
            t1 = time.perf_counter()
            c.rollback()
            ci_lats.append((t1 - t0) * 1000.0)
        ci_lats.sort()
        rows.append({
            "stage": stage,
            "operation": "checkin_checkout_pair",
            "runs": runs,
            "median_ms": round(statistics.median(ci_lats), 3),
            "p95_ms": round(ci_lats[max(0, int(0.95 * len(ci_lats)) - 1)], 3),
            "tps_est": round(1000.0 / statistics.median(ci_lats), 2),
        })

        # 2. Invoice create + sp_thanh_toan_hoa_don (rolled back cleanly)
        cur.execute("SELECT MaNhanVien FROM public.NHAN_VIEN WHERE MaChiNhanh='CN01' LIMIT 1;")
        nv = cur.fetchone()[0]
        cur.execute("SELECT MaSanPham FROM public.TON_KHO WHERE MaChiNhanh='CN01' AND SoLuongTon >= 5 LIMIT 1;")
        sp = cur.fetchone()[0]
        c.rollback()
        inv_lats = []
        for i in range(runs):
            hd = f"HD_WR_{i}"
            t0 = time.perf_counter()
            cur.execute("INSERT INTO public.HOA_DON(MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, KenhLap, HinhThucThanhToan) VALUES (%s, %s, 'HV32338', 'CN01', 'Offline', 'Tiền mặt');", (hd, nv))
            cur.execute("INSERT INTO public.CHI_TIET_SAN_PHAM(MaHoaDon, MaSanPham, SoLuong, DonGia) VALUES (%s, %s, 1, 500000);", (hd, sp))
            cur.execute("CALL public.sp_thanh_toan_hoa_don(%s, 'Tiền mặt');", (hd,))
            t1 = time.perf_counter()
            c.rollback()
            inv_lats.append((t1 - t0) * 1000.0)
        inv_lats.sort()
        rows.append({
            "stage": stage,
            "operation": "invoice_create_and_pay",
            "runs": runs,
            "median_ms": round(statistics.median(inv_lats), 3),
            "p95_ms": round(inv_lats[max(0, int(0.95 * len(inv_lats)) - 1)], 3),
            "tps_est": round(1000.0 / statistics.median(inv_lats), 2),
        })
        c.close()

    with (FINAL_RESULTS / "write-performance" / "write_summary.csv").open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)
    (FINAL_RESULTS / "write-performance" / "write_summary.json").write_text(json.dumps(rows, indent=2), encoding="utf-8")
    return rows


def run_concurrency_suite():
    import run_concurrency as rc
    levels = [(1, 100), (5, 100), (10, 100), (25, 100), (50, 100)]
    results = []
    for stage, db, _ in [("S0", "fitnesslife_bench_s0", False), ("S2", "fitnesslife_bench_s2", False), ("S3", "fitnesslife_bench_s3", True)]:
        for clients, tx in levels:
            rec = rc.run_level(stage, db, clients, tx)
            results.append(rec)
    with (FINAL_RESULTS / "concurrency" / "concurrency_summary.csv").open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(results[0].keys()))
        w.writeheader()
        w.writerows(results)
    (FINAL_RESULTS / "concurrency" / "concurrency_summary.json").write_text(json.dumps(results, indent=2), encoding="utf-8")
    return results


def run_integrity_checks():
    rows = []
    for stage, db, _ in STAGES:
        c = connect(db, autocommit=True)
        cur = c.cursor()
        cur.execute("""
            SELECT
                (SELECT COUNT(*) FROM public.CHECK_IN) AS ci_cnt,
                (SELECT COUNT(*) FROM public.CHECK_IN_GLOBAL_ID) AS ci_gid_cnt,
                (SELECT COUNT(*) FROM public.CHECK_IN_ACTIVE) AS cia_cnt,
                (SELECT COUNT(*) FROM public.CHECK_IN WHERE ThoiGianRa IS NULL) AS open_ci_cnt,
                (SELECT COUNT(*) FROM public.TON_KHO WHERE SoLuongTon < 0) AS neg_stock,
                (SELECT COUNT(*) FROM public.HOA_DON WHERE HinhThucThanhToan NOT IN ('Tiền mặt','VNPay','Thẻ')) AS bad_pm
        """)
        r = cur.fetchone()
        c.close()
        rows.append({
            "stage": stage,
            "check_in": r[0],
            "check_in_global_id": r[1],
            "check_in_active": r[2],
            "open_check_in": r[3],
            "neg_stock": r[4],
            "bad_pm": r[5],
            "parity_ok": (r[0] == r[1] and r[2] == r[3] and r[4] == 0 and r[5] == 0),
        })
    (FINAL_RESULTS / "integrity" / "integrity_summary.json").write_text(json.dumps(rows, indent=2), encoding="utf-8")
    return rows


def generate_charts(q_sum, st_sum, wr_sum, conc_sum):
    colors = {"S0": "#64748b", "S1": "#2563eb", "S2": "#16a34a", "S3": "#ea580c"}
    qids = sorted({r["query_id"] for r in q_sum})
    stages = ["S0", "S1", "S2", "S3"]

    def q_map(metric):
        return {(r["stage"], r["query_id"]): r[metric] for r in q_sum}

    # 1. Q01-Q08 execution time comparison across S0-S3
    m_exec = q_map("exec_median_ms")
    x = list(range(len(qids)))
    w = 0.2
    fig, ax = plt.subplots(figsize=(12, 5))
    for i, st in enumerate(stages):
        vals = [m_exec[(st, q)] for q in qids]
        ax.bar([p + (i - 1.5) * w for p in x], vals, width=w, label=st, color=colors[st])
    ax.set_xticks(x); ax.set_xticklabels(qids)
    ax.set_ylabel("Median Execution Time (ms)")
    ax.set_title("Q01-Q08 Execution Time Comparison (S0-S3)")
    ax.legend(); fig.tight_layout()
    fig.savefig(FINAL_CHARTS / "01_q01_q08_execution_time.png", dpi=150); plt.close(fig)

    # 2. Query speedup comparison (S0 / best or S1..S3)
    fig, ax = plt.subplots(figsize=(12, 5))
    for i, st in enumerate(["S1", "S2", "S3"]):
        vals = [round(m_exec[("S0", q)] / max(m_exec[(st, q)], 0.001), 2) for q in qids]
        ax.bar([p + (i - 1) * 0.25 for p in x], vals, width=0.25, label=f"{st} vs S0", color=colors[st])
    ax.axhline(1.0, color="black", linestyle="--", linewidth=0.8)
    ax.set_xticks(x); ax.set_xticklabels(qids)
    ax.set_ylabel("Speedup (x)")
    ax.set_title("Query Speedup vs S0 Baseline")
    ax.legend(); fig.tight_layout()
    fig.savefig(FINAL_CHARTS / "02_query_speedup.png", dpi=150); plt.close(fig)

    # 3. Logical buffer access (shared_hit_blocks + shared_read_blocks)
    m_hit = q_map("shared_hit_blocks"); m_read = q_map("shared_read_blocks")
    fig, ax = plt.subplots(figsize=(12, 5))
    for i, st in enumerate(stages):
        vals = [m_hit[(st, q)] + m_read[(st, q)] for q in qids]
        ax.bar([p + (i - 1.5) * w for p in x], vals, width=w, label=st, color=colors[st])
    ax.set_xticks(x); ax.set_xticklabels(qids)
    ax.set_ylabel("Shared Buffers (Hits + Reads)")
    ax.set_title("Logical Buffer Access Comparison (S0-S3)")
    ax.legend(); fig.tight_layout()
    fig.savefig(FINAL_CHARTS / "03_logical_buffers.png", dpi=150); plt.close(fig)

    # 4. Planning time comparison
    m_plan = q_map("plan_median_ms")
    fig, ax = plt.subplots(figsize=(12, 5))
    for i, st in enumerate(stages):
        vals = [m_plan[(st, q)] for q in qids]
        ax.bar([p + (i - 1.5) * w for p in x], vals, width=w, label=st, color=colors[st])
    ax.set_xticks(x); ax.set_xticklabels(qids)
    ax.set_ylabel("Median Planning Time (ms)")
    ax.set_title("Planning Time Comparison (S0-S3)")
    ax.legend(); fig.tight_layout()
    fig.savefig(FINAL_CHARTS / "04_planning_time.png", dpi=150); plt.close(fig)

    # 5. Storage overhead comparison
    fig, ax = plt.subplots(figsize=(9, 5))
    st_names = [r["stage"] for r in st_sum]
    ax.bar(st_names, [r["data_mb"] for r in st_sum], label="Data (MB)", color="#3b82f6")
    ax.bar(st_names, [r["index_mb"] for r in st_sum], bottom=[r["data_mb"] for r in st_sum], label="Indexes (MB)", color="#f59e0b")
    ax.bar(st_names, [r["mv_mb"] for r in st_sum], bottom=[r["data_mb"] + r["index_mb"] for r in st_sum], label="MVs (MB)", color="#ef4444")
    ax.set_ylabel("Size (MB)"); ax.set_title("Storage Overhead Comparison (S0-S3)")
    ax.legend(); fig.tight_layout()
    fig.savefig(FINAL_CHARTS / "05_storage_overhead.png", dpi=150); plt.close(fig)

    # 6. Write latency comparison
    fig, ax = plt.subplots(figsize=(9, 5))
    ops = ["checkin_checkout_pair", "invoice_create_and_pay"]
    for i, st in enumerate(stages):
        vals = [next(r["median_ms"] for r in wr_sum if r["stage"] == st and r["operation"] == op) for op in ops]
        ax.bar([p + (i - 1.5) * 0.2 for p in range(len(ops))], vals, width=0.2, label=st, color=colors[st])
    ax.set_xticks([0, 1]); ax.set_xticklabels(["Check-in + Checkout", "Invoice Create + Pay"])
    ax.set_ylabel("Median Latency (ms)"); ax.set_title("Write Latency Comparison (S0-S3)")
    ax.legend(); fig.tight_layout()
    fig.savefig(FINAL_CHARTS / "06_write_latency.png", dpi=150); plt.close(fig)

    # 7 & 8. Concurrency throughput & P95 latency
    conc_stages = sorted({r["state"] for r in conc_sum})
    clients_list = sorted({r["clients"] for r in conc_sum})
    fig, ax = plt.subplots(figsize=(9, 5))
    for st in conc_stages:
        vals = [next(r["tps"] for r in conc_sum if r["state"] == st and r["clients"] == cl) for cl in clients_list]
        ax.plot(clients_list, vals, marker="o", label=st, color=colors.get(st, "#000"))
    ax.set_xlabel("Concurrent Clients"); ax.set_ylabel("Throughput (TPS)")
    ax.set_title("Concurrency Throughput by Client Count (sp_checkin + sp_checkout)")
    ax.legend(); fig.tight_layout()
    fig.savefig(FINAL_CHARTS / "07_concurrency_tps.png", dpi=150); plt.close(fig)

    fig, ax = plt.subplots(figsize=(9, 5))
    for st in conc_stages:
        vals = [next(r["p95_ms"] for r in conc_sum if r["state"] == st and r["clients"] == cl) for cl in clients_list]
        ax.plot(clients_list, vals, marker="o", label=st, color=colors.get(st, "#000"))
    ax.axhline(50.0, color="red", linestyle="--", label="50 ms Target")
    ax.set_xlabel("Concurrent Clients"); ax.set_ylabel("P95 Latency (ms)")
    ax.set_title("Concurrency P95 Latency vs 50 ms Target")
    ax.legend(); fig.tight_layout()
    fig.savefig(FINAL_CHARTS / "08_concurrency_p95_vs_target.png", dpi=150); plt.close(fig)

    # 9. Check-in (Q02) latency vs 50 ms target
    fig, ax = plt.subplots(figsize=(8, 5))
    q02_med = [m_exec[(st, "Q02")] for st in stages]
    q02_p95 = [next(r["exec_p95_ms"] for r in q_sum if r["stage"] == st and r["query_id"] == "Q02") for st in stages]
    ax.bar([i - 0.15 for i in range(4)], q02_med, width=0.3, label="Median (ms)", color="#2563eb")
    ax.bar([i + 0.15 for i in range(4)], q02_p95, width=0.3, label="P95 (ms)", color="#f97316")
    ax.axhline(50.0, color="red", linestyle="--", label="50 ms SLA")
    ax.set_xticks(range(4)); ax.set_xticklabels(stages)
    ax.set_ylabel("Latency (ms)"); ax.set_title("Official sp_checkin (Q02) Latency vs 50 ms Target")
    ax.legend(); fig.tight_layout()
    fig.savefig(FINAL_CHARTS / "09_checkin_vs_50ms.png", dpi=150); plt.close(fig)

    # 10. MV refresh cost
    s3_st = next(r for r in st_sum if r["stage"] == "S3")
    fig, ax = plt.subplots(figsize=(7, 4))
    ax.bar(["Standard Refresh", "Concurrent Refresh"], [s3_st["mv_refresh_std_ms"], s3_st["mv_refresh_conc_ms"]], color=["#2563eb", "#16a34a"])
    ax.set_ylabel("Duration (ms)"); ax.set_title("Materialized View Refresh Cost (S3)")
    fig.tight_layout()
    fig.savefig(FINAL_CHARTS / "10_mv_refresh_cost.png", dpi=150); plt.close(fig)


if __name__ == "__main__":
    ensure_dirs()
    print("1. Environment & Dataset...")
    collect_environment()
    collect_dataset_equivalence()
    print("2. Query Performance (Q01-Q08 x 30 runs)...")
    q_sum = run_query_benchmarks(warmup=3, runs=30)
    print("3. Storage & MV Refresh...")
    st_sum = run_storage_benchmark()
    print("4. Write Performance...")
    wr_sum = run_write_benchmark(runs=30)
    print("5. Concurrency Benchmark...")
    conc_sum = run_concurrency_suite()
    print("6. Post-Benchmark Integrity...")
    integ = run_integrity_checks()
    print("7. Generating 10 Final Charts...")
    generate_charts(q_sum, st_sum, wr_sum, conc_sum)
    print("ALL_FINAL_BENCHMARK_DONE")

