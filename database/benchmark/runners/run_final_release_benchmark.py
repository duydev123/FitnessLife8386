#!/usr/bin/env python3
"""
FitnessLife8386 — Final Release Physical Database Benchmark Runner
Branch: refactor/database-structure
Output: database/benchmark/results/final_release/

Measures Phases 1-8 across isolated databases:
  - S0: fitnesslife_rel_s0 (Baseline)
  - S1: fitnesslife_rel_s1 (Indexing)
  - S2: fitnesslife_rel_s2 (Range Partitioning + Global ID)
  - S3: fitnesslife_rel_s3 (Materialized Views)
Never modifies fitnesslife_dev or historical benchmark results.
"""

import csv
import hashlib
import json
import math
import os
import platform
import statistics
import subprocess
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import psycopg2

ROOT_DIR = Path(__file__).resolve().parent.parent
QUERIES_DIR = ROOT_DIR / "queries"
OUT_DIR = ROOT_DIR / "results" / "final_release"
PLANS_DIR = OUT_DIR / "execution_plans"
CHARTS_DIR = OUT_DIR / "charts"

STAGES = [
    ("S0", "fitnesslife_rel_s0", False),
    ("S1", "fitnesslife_rel_s1", False),
    ("S2", "fitnesslife_rel_s2", False),
    ("S3", "fitnesslife_rel_s3", True),
]

WARMUP_RUNS = 3
MEASURED_RUNS = 30

OFFICIAL_Q02_SQL = (
    "CALL public.sp_checkin('HV32338', 'CN01', 'Gate-A', 'QR-01', "
    "(CURRENT_DATE::timestamp + INTERVAL '10 hours')::timestamp, NULL, NULL, NULL, NULL)"
)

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
    conn = psycopg2.connect(
        host=os.environ.get("PGHOST", "127.0.0.1"),
        port=int(os.environ.get("PGPORT", "5434")),
        dbname=dbname,
        user=os.environ.get("PGUSER", "fitnesslife"),
        password=os.environ.get("PGPASSWORD", ""),
    )
    conn.autocommit = autocommit
    return conn


def load_query_sql(qf: Path) -> str:
    lines = qf.read_text(encoding="utf-8").splitlines()
    return "\n".join(ln for ln in lines if not ln.strip().startswith("--")).strip().rstrip(";")


def percentile(sorted_vals: list[float], p: float) -> float:
    if not sorted_vals:
        return 0.0
    k = (len(sorted_vals) - 1) * p
    f = math.floor(k)
    c = math.ceil(k)
    if f == c:
        return sorted_vals[int(k)]
    return sorted_vals[f] + (sorted_vals[c] - sorted_vals[f]) * (k - f)


def summarize_ms(vals: list[float]) -> dict:
    s = sorted(vals)
    return {
        "runs": len(s),
        "min_ms": round(s[0], 3),
        "max_ms": round(s[-1], 3),
        "mean_ms": round(statistics.mean(s), 3),
        "median_ms": round(statistics.median(s), 3),
        "p95_ms": round(percentile(s, 0.95), 3),
        "p99_ms": round(percentile(s, 0.99), 3),
        "stddev_ms": round(statistics.stdev(s) if len(s) > 1 else 0.0, 3),
    }


def fingerprint(rows) -> str:
    h = hashlib.sha256()
    for r in rows:
        h.update(repr(r).encode("utf-8") + b"\n")
    return h.hexdigest()[:16]


def collect_environment() -> dict:
    git_commit = subprocess.check_output(["git", "rev-parse", "HEAD"], text=True).strip()
    git_branch = subprocess.check_output(["git", "branch", "--show-current"], text=True).strip()
    with connect("fitnesslife_rel_s3") as conn, conn.cursor() as cur:
        cur.execute("SELECT version();")
        pg_ver = cur.fetchone()[0]
        settings = {}
        for name in [
            "shared_buffers", "work_mem", "maintenance_work_mem",
            "effective_cache_size", "max_connections", "random_page_cost",
            "enable_partition_pruning", "jit",
        ]:
            cur.execute("SHOW " + name + ";")
            settings[name] = cur.fetchone()[0]
    return {
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "git_branch": git_branch,
        "git_commit": git_commit,
        "os": platform.platform(),
        "python_version": platform.python_version(),
        "cpu_count_logical": os.cpu_count(),
        "postgresql_version": pg_ver,
        "pg_settings": settings,
    }


def verify_dataset_consistency() -> dict:
    tables = [
        "HANG_HOI_VIEN", "CHI_NHANH", "GOI_DICH_VU", "SAN_PHAM", "NHAN_VIEN",
        "HOI_VIEN", "TON_KHO", "HOA_DON", "CHI_TIET_SAN_PHAM", "CHI_TIET_DICH_VU",
        "DANG_KY_GOI", "LICH_HEN_PT", "CHECK_IN",
    ]
    report = {"stages": {}, "consistent": True}
    baseline_counts = None
    baseline_ci_hash = None
    for stage, db, _ in STAGES:
        counts = {}
        with connect(db) as conn, conn.cursor() as cur:
            for t in tables:
                cur.execute(f"SELECT COUNT(*) FROM public.{t};")
                counts[t] = cur.fetchone()[0]
            cur.execute(
                "SELECT COALESCE(SUM(hashtext(MaCheckIn || '|' || MaHoiVien || '|' || MaChiNhanh || '|' || ThoiGianVao::text)::bigint), 0) "
                "FROM public.CHECK_IN;"
            )
            ci_checksum = str(cur.fetchone()[0])
        report["stages"][stage] = {"counts": counts, "check_in_checksum": ci_checksum}
        if baseline_counts is None:
            baseline_counts = counts
            baseline_ci_hash = ci_checksum
        elif counts != baseline_counts or ci_checksum != baseline_ci_hash:
            report["consistent"] = False
    return report


def run_query_benchmarks() -> list[dict]:
    PLANS_DIR.mkdir(parents=True, exist_ok=True)
    rows_out = []
    q_files = sorted(QUERIES_DIR.glob("Q*.sql"))

    for qf in q_files:
        qid = qf.name.split("_")[0]
        base_sql = load_query_sql(qf)
        if qid == "Q02":
            base_sql = OFFICIAL_Q02_SQL
        elif qid == "Q05":
            base_sql = OFFICIAL_Q05_SQL

        stage_fps = {}
        for stage, db, use_s3 in STAGES:
            sql = base_sql
            if use_s3 and qid in {"Q04", "Q06", "Q07"}:
                s3_file = QUERIES_DIR / "s3_reporting" / qf.name
                if s3_file.exists():
                    sql = load_query_sql(s3_file)

            conn = connect(db)
            latencies_ms = []
            plan_json = None
            plan_time = None
            exec_time = None
            shared_hit = None
            shared_read = None
            fp = "WRITE_SP"

            try:
                with conn.cursor() as cur:
                    if qid == "Q02":
                        for _ in range(WARMUP_RUNS):
                            cur.execute(sql)
                            conn.rollback()
                        for _ in range(MEASURED_RUNS):
                            t0 = time.perf_counter()
                            cur.execute(sql)
                            res = cur.fetchone()
                            t1 = time.perf_counter()
                            conn.rollback()
                            latencies_ms.append((t1 - t0) * 1000.0)
                            fp = f"SP:{res[0] if res else 'OK'}"
                        plan_json = {"note": "CALL public.sp_checkin inside ROLLBACK (procedural PL/pgSQL transaction)"}
                    else:
                        for _ in range(WARMUP_RUNS):
                            cur.execute(sql)
                            cur.fetchall()
                        for i in range(MEASURED_RUNS):
                            t0 = time.perf_counter()
                            cur.execute(sql)
                            data = cur.fetchall()
                            t1 = time.perf_counter()
                            latencies_ms.append((t1 - t0) * 1000.0)
                            if i == 0:
                                fp = fingerprint(data)
                        cur.execute(f"EXPLAIN (ANALYZE, BUFFERS, SETTINGS, FORMAT JSON) {sql}")
                        plan_json = cur.fetchone()[0][0]
                        plan_time = round(float(plan_json.get("Planning Time", 0.0)), 3)
                        exec_time = round(float(plan_json.get("Execution Time", 0.0)), 3)
                        root_plan = plan_json.get("Plan", {})
                        shared_hit = int(root_plan.get("Shared Hit Blocks", 0))
                        shared_read = int(root_plan.get("Shared Read Blocks", 0))
            finally:
                conn.close()

            (PLANS_DIR / f"{stage}_{qid}.json").write_text(
                json.dumps(plan_json, indent=2, ensure_ascii=False), encoding="utf-8"
            )
            stats = summarize_ms(latencies_ms)
            stage_fps[stage] = fp
            rows_out.append({
                "query_id": qid,
                "stage": stage,
                **stats,
                "explain_planning_ms": plan_time,
                "explain_execution_ms": exec_time,
                "shared_hit_blocks": shared_hit,
                "shared_read_blocks": shared_read,
                "result_fingerprint": fp,
            })

        # Flag fingerprint equivalence across S0-S3
        unique_fps = set(stage_fps.values())
        for r in rows_out:
            if r["query_id"] == qid:
                r["equivalent_across_stages"] = (len(unique_fps) == 1)

    return rows_out


def run_storage_overhead() -> list[dict]:
    out = []
    for stage, db, has_mv in STAGES:
        with connect(db) as conn, conn.cursor() as cur:
            cur.execute("SELECT pg_database_size(%s);", (db,))
            total_db_bytes = cur.fetchone()[0]

            cur.execute("""
                SELECT
                    COALESCE(SUM(pg_table_size(c.oid)), 0) AS table_bytes,
                    COALESCE(SUM(pg_indexes_size(c.oid)), 0) AS index_bytes
                FROM pg_class c
                JOIN pg_namespace n ON n.oid = c.relnamespace
                WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p');
            """)
            table_bytes, index_bytes = cur.fetchone()

            cur.execute("""
                SELECT COALESCE(SUM(pg_total_relation_size(c.oid)), 0)
                FROM pg_class c
                JOIN pg_namespace n ON n.oid = c.relnamespace
                WHERE n.nspname = 'public' AND c.relispartition;
            """)
            partition_bytes = cur.fetchone()[0]

            mv_bytes = 0
            if has_mv:
                cur.execute("""
                    SELECT COALESCE(SUM(pg_total_relation_size(c.oid)), 0)
                    FROM pg_class c
                    JOIN pg_namespace n ON n.oid = c.relnamespace
                    WHERE n.nspname = 'public' AND c.relkind = 'm';
                """)
                mv_bytes = cur.fetchone()[0]

            out.append({
                "stage": stage,
                "total_db_mb": round(float(total_db_bytes) / (1024 * 1024), 2),
                "table_mb": round(float(table_bytes) / (1024 * 1024), 2),
                "index_mb": round(float(index_bytes) / (1024 * 1024), 2),
                "partition_total_mb": round(float(partition_bytes) / (1024 * 1024), 2),
                "mv_total_mb": round(float(mv_bytes) / (1024 * 1024), 2),
            })
    return out


def run_write_overhead() -> list[dict]:
    out = []
    for stage, db, has_mv in STAGES:
        # 1. Check-in + Check-out transaction (rolled back)
        ci_times = []
        with connect(db) as conn, conn.cursor() as cur:
            for _ in range(3):
                cur.execute(OFFICIAL_Q02_SQL)
                conn.rollback()
            for _ in range(20):
                t0 = time.perf_counter()
                cur.execute(OFFICIAL_Q02_SQL)
                cur.execute("CALL public.sp_checkout('HV32338', NULL, NULL, NULL, NULL, NULL)")
                t1 = time.perf_counter()
                conn.rollback()
                ci_times.append((t1 - t0) * 1000.0)
        out.append({"stage": stage, "operation": "checkin_checkout_tx", **summarize_ms(ci_times)})

        # 2. Invoice payment SP (create draft invoice -> sp_thanh_toan_hoa_don inside rollback)
        inv_times = []
        with connect(db) as conn, conn.cursor() as cur:
            for i in range(15):
                hd_id = f"HD_BENCH_{i:04d}"
                cur.execute(
                    "INSERT INTO public.HOA_DON (MaHoaDon, MaHoiVien, MaChiNhanh, KenhLap, HinhThucThanhToan, TrangThai) "
                    "VALUES (%s, 'HV32338', 'CN01', 'Online', 'VNPay', 'Chưa thanh toán')",
                    (hd_id,),
                )
                cur.execute(
                    "INSERT INTO public.CHI_TIET_DICH_VU (MaHoaDon, MaGoi, SoLuong, DonGia) "
                    "SELECT %s, MaGoi, 1, DonGiaNiemYet FROM public.GOI_DICH_VU LIMIT 1",
                    (hd_id,),
                )
                t0 = time.perf_counter()
                cur.execute("CALL public.sp_thanh_toan_hoa_don(%s, 'VNPay')", (hd_id,))
                t1 = time.perf_counter()
                conn.rollback()
                inv_times.append((t1 - t0) * 1000.0)
        out.append({"stage": stage, "operation": "invoice_payment_sp", **summarize_ms(inv_times)})

        # 3. MV refresh on S3
        if has_mv:
            mv_times = []
            conn_auto = connect(db, autocommit=True)
            try:
                with conn_auto.cursor() as cur:
                    for _ in range(3):
                        t0 = time.perf_counter()
                        cur.execute("REFRESH MATERIALIZED VIEW CONCURRENTLY public.mv_thong_ke_checkin_thang;")
                        cur.execute("REFRESH MATERIALIZED VIEW CONCURRENTLY public.mv_doanh_thu_thang_chinhanh;")
                        t1 = time.perf_counter()
                        mv_times.append((t1 - t0) * 1000.0)
            finally:
                conn_auto.close()
            out.append({"stage": stage, "operation": "mv_refresh_concurrently", **summarize_ms(mv_times)})
    return out


def run_concurrency_benchmarks() -> list[dict]:
    client_counts = [1, 5, 10, 25, 50]
    workloads = ["single_branch_CN01", "multi_branch_12"]
    results = []

    # Pre-fetch 50 distinct eligible members not currently checked in
    with connect("fitnesslife_rel_s3") as conn, conn.cursor() as cur:
        cur.execute("""
            SELECT DISTINCT dk.MaHoiVien
            FROM public.DANG_KY_GOI dk
            WHERE dk.TrangThai = 'Đang hiệu lực'
              AND NOT EXISTS (SELECT 1 FROM public.CHECK_IN_ACTIVE a WHERE a.MaHoiVien = dk.MaHoiVien)
            ORDER BY dk.MaHoiVien
            LIMIT 60;
        """)
        eligible_members = [r[0] for r in cur.fetchall()]

    branches = [f"CN{i:02d}" for i in range(1, 13)]

    for stage, db, _ in STAGES:
        for workload in workloads:
            for n_clients in client_counts:
                latencies = []
                errors = 0
                deadlocks = 0
                rollbacks = 0

                def worker(idx: int):
                    nonlocal errors, deadlocks, rollbacks
                    hv = eligible_members[idx]
                    branch = "CN01" if workload == "single_branch_CN01" else branches[idx % 12]
                    conn = connect(db)
                    try:
                        with conn.cursor() as cur:
                            for tx_i in range(2):
                                t0 = time.perf_counter()
                                try:
                                    cur.execute(
                                        "CALL public.sp_checkin(%s, %s, 'Gate-Conc', 'Kiosk-Conc', "
                                        "(CURRENT_DATE::timestamp + INTERVAL '10 hours' + (%s * INTERVAL '1 minute'))::timestamp, "
                                        "NULL, NULL, NULL, NULL)",
                                        (hv, branch, tx_i * 5),
                                    )
                                    res = cur.fetchone()
                                    if res and res[0]:
                                        cur.execute("CALL public.sp_checkout(%s, NULL, NULL, NULL, NULL, NULL)", (hv,))
                                        conn.commit()
                                    else:
                                        conn.rollback()
                                        rollbacks += 1
                                except psycopg2.errors.DeadlockDetected:
                                    conn.rollback()
                                    deadlocks += 1
                                    errors += 1
                                except Exception:
                                    conn.rollback()
                                    errors += 1
                                t1 = time.perf_counter()
                                latencies.append((t1 - t0) * 1000.0)
                    finally:
                        conn.close()

                t_start = time.perf_counter()
                with ThreadPoolExecutor(max_workers=n_clients) as ex:
                    list(ex.map(worker, range(n_clients)))
                total_sec = time.perf_counter() - t_start

                # Clean up concurrency-generated CHECK_IN rows so dataset stays clean
                with connect(db) as conn, conn.cursor() as cur:
                    cur.execute("DELETE FROM public.CHECK_IN WHERE CuaKiemSoat = 'Gate-Conc';")
                    conn.commit()

                total_tx = len(latencies)
                stats = summarize_ms(latencies) if latencies else {"median_ms": 0.0, "p95_ms": 0.0, "p99_ms": 0.0}
                results.append({
                    "stage": stage,
                    "workload": workload,
                    "clients": n_clients,
                    "transactions": total_tx,
                    "total_sec": round(total_sec, 3),
                    "tps": round(total_tx / total_sec, 2) if total_sec > 0 else 0.0,
                    "p50_ms": stats["median_ms"],
                    "p95_ms": stats["p95_ms"],
                    "p99_ms": stats["p99_ms"],
                    "error_count": errors,
                    "error_rate_pct": round((errors / total_tx) * 100, 2) if total_tx > 0 else 0.0,
                    "deadlocks": deadlocks,
                    "rollbacks": rollbacks,
                })
    return results


def run_new_features_benchmark() -> list[dict]:
    db = "fitnesslife_rel_s3"
    results = []

    # 1. CHECKOUT_IDEMPOTENCY insert/lookup overhead
    idemp_times = []
    with connect(db) as conn, conn.cursor() as cur:
        for i in range(25):
            key = f"BENCH_IDEMP_{i:04d}"
            hd_id = f"HD_IDEMP_{i:04d}"
            cur.execute(
                "INSERT INTO public.HOA_DON (MaHoaDon, MaHoiVien, MaChiNhanh, KenhLap, HinhThucThanhToan, TrangThai) "
                "VALUES (%s, 'HV32338', 'CN01', 'Online', 'VNPay', 'Chưa thanh toán')",
                (hd_id,),
            )
            t0 = time.perf_counter()
            cur.execute("SELECT pg_advisory_xact_lock(hashtext(%s));", (f"HV32338:{key}",))
            cur.execute(
                "SELECT MaHoaDon FROM public.CHECKOUT_IDEMPOTENCY WHERE MaHoiVien = 'HV32338' AND IdempotencyKey = %s;",
                (key,),
            )
            cur.execute(
                "INSERT INTO public.CHECKOUT_IDEMPOTENCY (MaHoiVien, IdempotencyKey, PayloadFingerprint, MaHoaDon) "
                "VALUES ('HV32338', %s, repeat('a', 64), %s);",
                (key, hd_id),
            )
            t1 = time.perf_counter()
            conn.rollback()
            idemp_times.append((t1 - t0) * 1000.0)
    results.append({"feature": "checkout_idempotency_sql_lock_insert", **summarize_ms(idemp_times)})

    # 2. QR_PASS_TOKEN issuance + prior revocation
    qr_issue_times = []
    with connect(db) as conn, conn.cursor() as cur:
        for _ in range(25):
            jti = str(uuid.uuid4())
            t0 = time.perf_counter()
            cur.execute(
                "UPDATE public.QR_PASS_TOKEN SET RevokedAt = LOCALTIMESTAMP "
                "WHERE MaHoiVien = 'HV32338' AND UsedAt IS NULL AND RevokedAt IS NULL;"
            )
            cur.execute(
                "INSERT INTO public.QR_PASS_TOKEN (Jti, MaHoiVien, IssuedAt, ExpiresAt) "
                "VALUES (%s, 'HV32338', LOCALTIMESTAMP, LOCALTIMESTAMP + INTERVAL '5 minutes');",
                (jti,),
            )
            t1 = time.perf_counter()
            conn.commit()
            qr_issue_times.append((t1 - t0) * 1000.0)
        cur.execute("DELETE FROM public.QR_PASS_TOKEN WHERE MaHoiVien = 'HV32338';")
        conn.commit()
    results.append({"feature": "qr_pass_issue_and_revoke_sql", **summarize_ms(qr_issue_times)})

    # 3. Atomic QR consume + sp_checkin
    qr_consume_times = []
    with connect(db) as conn, conn.cursor() as cur:
        for _ in range(20):
            jti = str(uuid.uuid4())
            cur.execute(
                "INSERT INTO public.QR_PASS_TOKEN (Jti, MaHoiVien, IssuedAt, ExpiresAt) "
                "VALUES (%s, 'HV32338', LOCALTIMESTAMP, LOCALTIMESTAMP + INTERVAL '5 minutes');",
                (jti,),
            )
            t0 = time.perf_counter()
            cur.execute(
                "UPDATE public.QR_PASS_TOKEN SET UsedAt = LOCALTIMESTAMP, UsedByDevice = 'KIOSK-01', UsedAction = 'CHECKIN' "
                "WHERE Jti = %s AND MaHoiVien = 'HV32338' AND UsedAt IS NULL AND RevokedAt IS NULL AND ExpiresAt > LOCALTIMESTAMP "
                "RETURNING Jti;",
                (jti,),
            )
            cur.execute(OFFICIAL_Q02_SQL)
            t1 = time.perf_counter()
            conn.rollback()
            qr_consume_times.append((t1 - t0) * 1000.0)
    results.append({"feature": "qr_atomic_consume_plus_sp_checkin_sql", **summarize_ms(qr_consume_times)})

    # 4. Concurrent multi-Kiosk QR consumption race (10 clients, 1 QR token -> exactly 1 succeeds, 9 rejected)
    shared_jti = str(uuid.uuid4())
    with connect(db) as conn, conn.cursor() as cur:
        cur.execute(
            "INSERT INTO public.QR_PASS_TOKEN (Jti, MaHoiVien, IssuedAt, ExpiresAt) "
            "VALUES (%s, 'HV32338', LOCALTIMESTAMP, LOCALTIMESTAMP + INTERVAL '5 minutes');",
            (shared_jti,),
        )
        conn.commit()

    race_outcomes = []
    def qr_racer(k_idx: int):
        c = connect(db)
        try:
            with c.cursor() as cur:
                cur.execute(
                    "UPDATE public.QR_PASS_TOKEN SET UsedAt = LOCALTIMESTAMP, UsedByDevice = %s, UsedAction = 'CHECKIN' "
                    "WHERE Jti = %s AND MaHoiVien = 'HV32338' AND UsedAt IS NULL AND RevokedAt IS NULL AND ExpiresAt > LOCALTIMESTAMP "
                    "RETURNING Jti;",
                    (f"KIOSK-{k_idx:02d}", shared_jti),
                )
                won = cur.rowcount == 1
                c.commit()
                race_outcomes.append(won)
        finally:
            c.close()

    with ThreadPoolExecutor(max_workers=10) as ex:
        list(ex.map(qr_racer, range(10)))
    with connect(db) as conn, conn.cursor() as cur:
        cur.execute("DELETE FROM public.QR_PASS_TOKEN WHERE Jti = %s;", (shared_jti,))
        conn.commit()
    results.append({
        "feature": "concurrent_10_kiosk_single_qr_race",
        "winners": sum(1 for w in race_outcomes if w),
        "rejected": sum(1 for w in race_outcomes if not w),
    })
    return results


def run_data_integrity_checks() -> dict:
    db = "fitnesslife_rel_s3"
    checks = {}
    with connect(db) as conn, conn.cursor() as cur:
        queries = {
            "negative_stock": "SELECT COUNT(*) FROM public.TON_KHO WHERE SoLuongTon < 0;",
            "negative_points_or_spend": "SELECT COUNT(*) FROM public.HOI_VIEN WHERE DiemTichLuy < 0 OR TongChiTieuNam < 0;",
            "orphan_ctdv": "SELECT COUNT(*) FROM public.CHI_TIET_DICH_VU c LEFT JOIN public.HOA_DON h ON h.MaHoaDon=c.MaHoaDon WHERE h.MaHoaDon IS NULL;",
            "orphan_ctsp": "SELECT COUNT(*) FROM public.CHI_TIET_SAN_PHAM c LEFT JOIN public.HOA_DON h ON h.MaHoaDon=c.MaHoaDon WHERE h.MaHoaDon IS NULL;",
            "duplicate_global_checkin_id": "SELECT COUNT(*) FROM (SELECT MaCheckIn FROM public.CHECK_IN GROUP BY MaCheckIn HAVING COUNT(*) > 1) s;",
            "checkin_global_id_parity_diff": "SELECT ABS((SELECT COUNT(*) FROM public.CHECK_IN) - (SELECT COUNT(*) FROM public.CHECK_IN_GLOBAL_ID));",
            "mv_checkin_diff": """
                SELECT COUNT(*) FROM (
                    SELECT DATE_TRUNC('month', ThoiGianVao)::date AS thang, MaChiNhanh, COUNT(*) AS cnt
                    FROM public.CHECK_IN GROUP BY 1, 2
                    EXCEPT
                    SELECT thang, MaChiNhanh, SoLuotCheckIn FROM public.mv_thong_ke_checkin_thang
                ) d;
            """,
            "mv_revenue_diff": """
                SELECT COUNT(*) FROM (
                    SELECT DATE_TRUNC('month', NgayLap)::date AS thang, MaChiNhanh, KenhLap, SUM(ThanhTien) AS rev
                    FROM public.HOA_DON WHERE TrangThai = 'Đã thanh toán' GROUP BY 1, 2, 3
                    EXCEPT
                    SELECT thang, MaChiNhanh, KenhLap, DoanhThuThucThu FROM public.mv_doanh_thu_thang_chinhanh
                ) d;
            """,
            "app_role_table_grants": "SELECT COUNT(*) FROM information_schema.role_table_grants WHERE grantee = 'fitnesslife_app';",
            "auth_role_table_grants": "SELECT COUNT(*) FROM information_schema.role_table_grants WHERE grantee = 'fitnesslife_auth';",
            "hq_role_table_grants": "SELECT COUNT(*) FROM information_schema.role_table_grants WHERE grantee = 'fitnesslife_hq';",
        }
        for k, sql in queries.items():
            cur.execute(sql)
            checks[k] = int(cur.fetchone()[0])
    checks["all_zero_integrity_pass"] = all(
        checks[k] == 0
        for k in [
            "negative_stock", "negative_points_or_spend", "orphan_ctdv", "orphan_ctsp",
            "duplicate_global_checkin_id", "checkin_global_id_parity_diff",
            "mv_checkin_diff", "mv_revenue_diff",
        ]
    )
    return checks


def generate_charts(q_rows: list[dict], s_rows: list[dict], c_rows: list[dict], nf_rows: list[dict]):
    CHARTS_DIR.mkdir(parents=True, exist_ok=True)
    plt.rcParams["figure.dpi"] = 140

    # Chart 1: Q01-Q08 Median Latency (S0 vs S3)
    qids = sorted(set(r["query_id"] for r in q_rows))
    s0_vals = [next(r["median_ms"] for r in q_rows if r["query_id"] == q and r["stage"] == "S0") for q in qids]
    s3_vals = [next(r["median_ms"] for r in q_rows if r["query_id"] == q and r["stage"] == "S3") for q in qids]
    x = range(len(qids))
    fig, ax = plt.subplots(figsize=(10, 5))
    ax.bar([i - 0.18 for i in x], s0_vals, width=0.35, label="S0 Baseline", color="#a1a1aa")
    ax.bar([i + 0.18 for i in x], s3_vals, width=0.35, label="S3 Full Optimization", color="#18181b")
    ax.set_xticks(list(x))
    ax.set_xticklabels(qids)
    ax.set_ylabel("Median Latency (ms)")
    ax.set_title("Q01-Q08 Median Query Latency: S0 Baseline vs S3 Final")
    ax.legend()
    plt.tight_layout()
    plt.savefig(CHARTS_DIR / "01_q01_q08_latency_s0_vs_s3.png")
    plt.close(fig)

    # Chart 2: Storage Comparison
    stages = [r["stage"] for r in s_rows]
    fig, ax = plt.subplots(figsize=(8, 4.5))
    ax.bar(stages, [r["table_mb"] for r in s_rows], label="Tables (MB)", color="#52525b")
    ax.bar(stages, [r["index_mb"] for r in s_rows], bottom=[r["table_mb"] for r in s_rows], label="Indexes (MB)", color="#18181b")
    ax.set_ylabel("Size (MB)")
    ax.set_title("Storage Breakdown Across S0-S3")
    ax.legend()
    plt.tight_layout()
    plt.savefig(CHARTS_DIR / "02_storage_comparison.png")
    plt.close(fig)

    # Chart 3: Concurrency TPS (S3 Single vs Multi Branch)
    clients = [1, 5, 10, 25, 50]
    sb = [next(r["tps"] for r in c_rows if r["stage"] == "S3" and r["workload"] == "single_branch_CN01" and r["clients"] == c) for c in clients]
    mb = [next(r["tps"] for r in c_rows if r["stage"] == "S3" and r["workload"] == "multi_branch_12" and r["clients"] == c) for c in clients]
    fig, ax = plt.subplots(figsize=(8, 4.5))
    ax.plot(clients, sb, marker="o", label="S3 Single-Branch (CN01)", color="#71717a")
    ax.plot(clients, mb, marker="s", label="S3 Multi-Branch (12 branches)", color="#18181b")
    ax.set_xlabel("Concurrent Clients")
    ax.set_ylabel("Throughput (TPS)")
    ax.set_title("S3 Concurrency Throughput: Single-Branch vs Multi-Branch")
    ax.legend()
    plt.tight_layout()
    plt.savefig(CHARTS_DIR / "03_concurrency_tps.png")
    plt.close(fig)

    # Chart 4: New Security Features SQL Latency
    nf_timed = [r for r in nf_rows if "median_ms" in r]
    fig, ax = plt.subplots(figsize=(8, 4))
    ax.barh([r["feature"] for r in nf_timed], [r["median_ms"] for r in nf_timed], color="#18181b")
    ax.set_xlabel("Median SQL Latency (ms)")
    ax.set_title("Security Hardening SQL Overhead (Idempotency & Single-Use QR)")
    plt.tight_layout()
    plt.savefig(CHARTS_DIR / "04_new_features_latency.png")
    plt.close(fig)


def write_csv(path: Path, rows: list[dict]):
    if not rows:
        return
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    env_info = collect_environment()
    (OUT_DIR / "environment.json").write_text(json.dumps(env_info, indent=2, ensure_ascii=False), encoding="utf-8")

    consistency = verify_dataset_consistency()
    (OUT_DIR / "dataset_consistency.json").write_text(json.dumps(consistency, indent=2, ensure_ascii=False), encoding="utf-8")
    if not consistency["consistent"]:
        raise RuntimeError("Dataset inconsistency detected across S0-S3!")

    q_rows = run_query_benchmarks()
    write_csv(OUT_DIR / "query_performance.csv", q_rows)
    (OUT_DIR / "query_performance.json").write_text(json.dumps(q_rows, indent=2, ensure_ascii=False), encoding="utf-8")

    s_rows = run_storage_overhead()
    write_csv(OUT_DIR / "storage_overhead.csv", s_rows)
    (OUT_DIR / "storage_overhead.json").write_text(json.dumps(s_rows, indent=2, ensure_ascii=False), encoding="utf-8")

    w_rows = run_write_overhead()
    write_csv(OUT_DIR / "write_overhead.csv", w_rows)
    (OUT_DIR / "write_overhead.json").write_text(json.dumps(w_rows, indent=2, ensure_ascii=False), encoding="utf-8")

    c_rows = run_concurrency_benchmarks()
    write_csv(OUT_DIR / "concurrency_results.csv", c_rows)
    (OUT_DIR / "concurrency_results.json").write_text(json.dumps(c_rows, indent=2, ensure_ascii=False), encoding="utf-8")

    nf_rows = run_new_features_benchmark()
    (OUT_DIR / "new_features_performance.json").write_text(json.dumps(nf_rows, indent=2, ensure_ascii=False), encoding="utf-8")

    integrity = run_data_integrity_checks()
    (OUT_DIR / "data_integrity_report.json").write_text(json.dumps(integrity, indent=2, ensure_ascii=False), encoding="utf-8")

    generate_charts(q_rows, s_rows, c_rows, nf_rows)
    print("FINAL_RELEASE_BENCHMARK_COMPLETE")


if __name__ == "__main__":
    main()

