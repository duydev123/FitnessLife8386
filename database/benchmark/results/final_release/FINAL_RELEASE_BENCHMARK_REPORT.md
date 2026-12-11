# FitnessLife8386 — Final Release Physical Database Benchmark Report

**Branch:** `refactor/database-structure`  
**Git Commit:** `1c911576690a0c849c56274e8192e23060d09588`  
**Output Directory:** `database/benchmark/results/final_release/`

---

## 1. Benchmark Environment (`environment.json`)
- **Database Engine:** PostgreSQL 16.16 (Debian 16.16-1.pgdg13+1, 64-bit) in Docker (`fitnesslife-postgres-audit`, port `5434`)
- **Host:** Windows 11, 12 logical CPUs (`13th Gen Intel Core i5-13420H`), Python `3.12.6`
- **Key PostgreSQL Settings:** `shared_buffers = 128MB`, `work_mem = 4MB`, `maintenance_work_mem = 64MB`, `effective_cache_size = 4GB`, `max_connections = 100`, `enable_partition_pruning = on`, `jit = on`

---

## 2. Dataset Consistency (`dataset_consistency.json`)
All four isolated stages (`fitnesslife_rel_s0`..`fitnesslife_rel_s3`) were built from the identical 779,487-row seeded dataset across 17 tables (`775,591` rows across the 13 audited tables in `dataset_consistency.json`: `CHECK_IN = 350,000`, `HOI_VIEN = 75,000`, `HOA_DON = 80,000`, `DANG_KY_GOI = 75,000`, `LICH_HEN_PT = 75,000`) cloned sequentially from `S0` → `S1` → `S2` → `S3`:
- **`CHECK_IN` row count across `S0`–`S3`:** `350,000` (identical)
- **`CHECK_IN` SHA/hashtext checksum across `S0`–`S3`:** `688049524769` (identical)
- **`consistent`:** `true`

---

## 3. Query Performance `Q01`–`Q08` (`3` warm-up + `30` measured runs)
All 8 queries produced identical `result_fingerprint` across `S0`–`S3` (`equivalent_across_stages = True`). Note: `median_ms` is end-to-end `psycopg2` client wall-clock time (includes ~0.8 ms localhost Docker TCP round-trip), while `explain_execution_ms` is PostgreSQL internal execution time.

| Query | `S0` Median (ms) | `S1` Median (ms) | `S2` Median (ms) | `S3` Median (ms) | Speedup (`S0 / S3`) | `S0` → `S3` Shared Hit Blocks | `S3` EXPLAIN Exec (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|
| **Q01** (Check membership) | 6.217 | 0.727 | 0.919 | 0.947 | **6.56×** | 837 → 8 | 0.044 |
| **Q02** (`sp_checkin` SP) | 1.618 | 1.389 | 1.427 | 1.419 | **1.14×** | — (PL/pgSQL) | — |
| **Q03** (Check-in history) | 15.719 | 0.757 | 1.348 | 1.447 | **10.86×** | 4,111 → 24 | 0.092 |
| **Q04** (Monthly check-in stats) | 603.833 | 568.906 | 571.517 | 1.305 | **462.71×** | 4,033 → 3 | 0.131 |
| **Q05** (Branch occupancy) | 12.551 | 1.466 | 1.398 | 1.436 | **8.74×** | 4,034 → 12 | 0.438 |
| **Q06** (Monthly revenue) | 37.410 | 45.257 | 41.173 | 0.845 | **44.27×** | 1,280 → 8 | 0.187 |
| **Q07** (Branch revenue) | 17.574 | 10.919 | 12.343 | 1.388 | **12.66×** | 1,281 → 4 | 0.210 |
| **Q08** (Member spending) | 15.985 | 1.786 | 1.078 | 1.061 | **15.07×** | 1,286 → 13 | 0.068 |

### Historical Comparison (`results/final/query-performance/query_summary.csv` vs `final_release`)
- Historical `results/final/query-performance/query_summary.csv` recorded `EXPLAIN` internal `Execution Time` (`0.038 ms` for `S3 Q01`, `0.064 ms` for `S3 Q04`). Comparing PostgreSQL internal `explain_execution_ms` directly (`0.044 ms` for `S3 Q01`, `0.131 ms` for `S3 Q04`) and buffer accesses (`8`, `24`, `3–4`, `12`, `8`, `4`, `13`) confirms **no performance regression** after adding `step8`–`step14` (`TAI_KHOAN`, `DICH_VU_CHI_NHANH`, `UNRANKED`, `CHECKOUT_IDEMPOTENCY`, `QR_PASS_TOKEN`).

---

## 4. Storage & Write Overhead (`storage_overhead.csv`, `write_overhead.csv`)

| Stage | Total DB (MB) | Tables (MB) | Indexes (MB) | Partitions (MB) | MVs (MB) | `sp_checkin`+`sp_checkout` Median (ms) | `sp_thanh_toan_hoa_don` Median (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|
| **S0** | 134.67 | 82.15 | 43.63 | 0.00 | 0.00 | 3.350 | 6.706 |
| **S1** | 184.30 | 81.30 | 94.03 | 0.00 | 0.00 | 3.637 | 6.056 |
| **S2** | 227.33 | 100.29 | 117.05 | 147.15 | 0.00 | 2.475 | 6.849 |
| **S3** | 227.76 | 100.34 | 117.11 | 147.20 | 0.23 | 3.368 | 6.355 |

- **S3 `REFRESH MATERIALIZED VIEW CONCURRENTLY` (both MVs):** Median **`804.908 ms`** (Min `795.588 ms`, Max `829.605 ms`).

---

## 5. Concurrency Benchmark (`concurrency_results.csv`, Official `sp_checkin` + `sp_checkout`)
- **Zero deadlocks (`0`) and zero unexpected technical errors (`0`)** across all 40 test combinations (`S0`–`S3` × `1, 5, 10, 25, 50` clients × single/multi-branch).
- **S3 Single-Branch (`CN01`) vs Multi-Branch (12 branches):**
  - `1` client: `47.75 TPS` (`P50 = 8.157 ms`) single-branch vs `63.82 TPS` (`P50 = 9.850 ms`) multi-branch
  - `25` clients: `141.24 TPS` (`P95 = 171.762 ms`) single-branch vs **`495.19 TPS`** (`P95 = 35.219 ms`) multi-branch
  - `50` clients: `136.35 TPS` (`P95 = 375.147 ms`) single-branch vs **`468.19 TPS`** (`P95 = 73.676 ms`) multi-branch (**3.43× higher throughput**)

---

## 6. New Security Feature Performance (`new_features_performance.json`, SQL-only)
- **`CHECKOUT_IDEMPOTENCY` advisory lock + lookup + insert:** Median **`2.145 ms`** (`P95 = 3.029 ms`, `25` runs)
- **`QR_PASS_TOKEN` issue + prior revocation:** Median **`2.439 ms`** (`P95 = 2.907 ms`, `25` runs)
- **Atomic QR consumption + `sp_checkin`:** Median **`1.929 ms`** (`P95 = 2.519 ms`, `20` runs)
- **Concurrent 10-Kiosk single-QR race:** **`1` winner, `9` rejected** (100% atomic anti-replay)

---

## 7. Data Integrity Verification (`data_integrity_report.json`)
- `negative_stock = 0`, `negative_points_or_spend = 0`, `orphan_ctdv = 0`, `orphan_ctsp = 0`, `duplicate_global_checkin_id = 0`, `checkin_global_id_parity_diff = 0`, `mv_checkin_diff = 0`, `mv_revenue_diff = 0`.
- Least-privilege grants verified: `fitnesslife_app` (`44` grants), `fitnesslife_auth` (`20` grants), `fitnesslife_hq` (`19` grants). **`all_zero_integrity_pass: true`**.

---

## 8. Reproduction
```bash
python database/benchmark/runners/run_final_release_benchmark.py
```
Charts are saved in `database/benchmark/results/final_release/charts/`.

