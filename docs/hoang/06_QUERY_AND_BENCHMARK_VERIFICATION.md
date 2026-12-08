# 06 — Query & Benchmark Verification Report

## 1. Benchmark Evidence Status (Step 6)
- S0–S3 physical database optimization and benchmarking were completed in Phase 2.5–2.6 (`database/step6_benchmark/`):
  - `CHECK_IN` range partitioning + `CHECK_IN_ACTIVE` registry + composite indexes + `mv_thong_ke_checkin_thang` & `mv_doanh_thu_thang_chinhanh`.

## 2. Backend Query Alignment with Step 5 Optimizations
- **`GET /api/v1/checkin/occupancy/:branchId`** & **Branch/HQ Overview active count**: Queries `public.CHECK_IN_ACTIVE` via `idx_checkin_active_cn (MaChiNhanh)` instead of scanning partitioned `CHECK_IN`.
- **`GET /api/v1/checkin/history`**: Applies `ci.ThoiGianVao >= $n::timestamp` and `ci.ThoiGianVao <= $n::timestamp` predicates to enable PostgreSQL partition pruning across `CHECK_IN` monthly partitions.
- **`GET /api/v1/reports/checkins/monthly` & `/revenue/monthly`**: Queries `mv_thong_ke_checkin_thang` (`idx_mv_tkci_thang_cn`) and `mv_doanh_thu_thang_chinhanh` (`idx_mv_dt_thang_cn_kenh`) directly.
- **`POST /api/v1/reports/refresh`**: Uses `REFRESH MATERIALIZED VIEW CONCURRENTLY` to avoid blocking concurrent dashboard reads.

## 3. Live PostgreSQL Check Status in Current Session
- During the current test run, Docker Desktop / PostgreSQL on `127.0.0.1:5434` was stopped (`TcpTestSucceeded: False`), so the live `EXPLAIN (ANALYZE, BUFFERS)` integration case in `server/tests/hoang_checkin_reports.test.ts` was cleanly skipped via `t.skip(...)`. Start Docker container `fitnesslife-postgres-audit` and re-run `npm test` in `server/` to execute the live DB assertion.

