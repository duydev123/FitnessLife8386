# FitnessLife8386 — Final Benchmark Acceptance Report

**Branch:** `refactor/database-structure`  
**Git Commit Before Benchmark Commit:** `1c911576690a0c849c56274e8192e23060d09588`  
**Independent Review Verdict:** **APPROVE**

---

## 1. Role Grants Reconciliation (`45/20/20` vs `44/20/19`)
Comparing `information_schema.role_table_grants` between `fitnesslife_dev` (`45/20/20`) and `fitnesslife_rel_s3` (`44/20/19`) shows **only 2 differences**:
- `fitnesslife_app | check_in | SELECT` (present on `fitnesslife_dev`, absent on `fitnesslife_rel_s3`)
- `fitnesslife_hq | check_in | SELECT` (present on `fitnesslife_dev`, absent on `fitnesslife_rel_s3`)

**Root Cause:** On `fitnesslife_dev` (installed via `database/install.sql`), `optimization/03_partition_check_in.sql` (`[5/17]`, which recreates `CHECK_IN` as `CHECK_IN_PART`) runs **before** `security/01_least_privilege_roles.sql` (`[10/17]`) and `schema/03_branch_service_and_hq_role.sql` (`[12/17]`). On `fitnesslife_rel_s3` (cloned from `S0` → `S1` → `S2` → `S3`), `S2` recreated `CHECK_IN` after `S0` had already run `security/01` and `schema/03`. All other 83 table privileges across `fitnesslife_app` (`44`), `fitnesslife_auth` (`20`), and `fitnesslife_hq` (`19`) are **100% identical**.

---

## 2. Full 17-Table Dataset Consistency & Clean Snapshot Verification
- **13 Audited Benchmark Tables (`dataset_consistency.json`):** `775,591` rows identical across `S0`–`S3`, `CHECK_IN = 350,000` rows, `check_in_checksum = 688049524769` (`consistent: true`).
- **Remaining 4 Seeded Business Tables (verified identically across `S0`–`S3`):**
  - `LICH_SU_CONG_TAC`: `592` rows
  - `LICH_LAM_VIEC_PT`: `1,304` rows
  - `PHIEU_CHUYEN_KHO`: `500` rows
  - `CHI_TIET_PHIEU_CHUYEN_KHO`: `1,500` rows
  - **Grand Total (all 17 seeded tables):** `775,591 + 3,896 = 779,487` rows identical across `S0`–`S3`.
- **Clean Snapshot State (`S0`–`S3`):** `RESIDUAL_HD = 0`, `RESIDUAL_CI = 0`, `RESIDUAL_QR = 0`.

---

## 3. Full Query Performance Table (`Q01`–`Q08` across `S0`, `S1`, `S2`, `S3`)
*(Note: `Median` / `P95` / `Mean` are **client-observed wall-clock latency** in `psycopg2` including ~0.8 ms Docker localhost TCP round-trip; `EXPLAIN Exec` is **PostgreSQL internal execution time**. Direct comparison against historical `results/final/query-performance/query_summary.csv` is made strictly on `EXPLAIN Exec`, NOT client wall-clock.)*

| Query | Stage | Min (ms) | Median (ms) | Mean (ms) | P95 (ms) | StdDev (ms) | EXPLAIN Plan (ms) | EXPLAIN Exec (ms) | Shared Hit Blocks | Fingerprint |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Q01 | S0 | 5.371 | 6.217 | 6.261 | 7.156 | 0.498 | 0.125 | 4.706 | 837 | `a5d91dcadb8e967c` |
| Q01 | S1 | 0.585 | 0.727 | 0.795 | 1.119 | 0.175 | 0.089 | 0.030 | 8 | `a5d91dcadb8e967c` |
| Q01 | S2 | 0.700 | 0.919 | 0.948 | 1.344 | 0.187 | 0.133 | 0.107 | 8 | `a5d91dcadb8e967c` |
| Q01 | S3 | 0.789 | 0.947 | 1.025 | 1.418 | 0.277 | 0.124 | 0.044 | 8 | `a5d91dcadb8e967c` |
| Q02 | S0 | 1.361 | 1.618 | 1.697 | 2.020 | 0.223 | — | — | — | `SP:True` |
| Q02 | S1 | 1.028 | 1.389 | 1.483 | 1.955 | 0.303 | — | — | — | `SP:True` |
| Q02 | S2 | 1.208 | 1.427 | 1.491 | 1.918 | 0.255 | — | — | — | `SP:True` |
| Q02 | S3 | 1.106 | 1.419 | 1.499 | 2.106 | 0.385 | — | — | — | `SP:True` |
| Q03 | S0 | 14.436 | 15.719 | 15.965 | 17.736 | 1.163 | 0.158 | 17.252 | 4,111 | `8e07187143a20966` |
| Q03 | S1 | 0.649 | 0.757 | 0.812 | 1.141 | 0.163 | 0.094 | 0.045 | 9 | `8e07187143a20966` |
| Q03 | S2 | 1.133 | 1.348 | 1.397 | 1.745 | 0.218 | 0.432 | 0.117 | 24 | `8e07187143a20966` |
| Q03 | S3 | 1.197 | 1.447 | 1.469 | 1.749 | 0.248 | 0.445 | 0.092 | 24 | `8e07187143a20966` |
| Q04 | S0 | 545.558 | 603.833 | 610.133 | 678.895 | 39.616 | 0.137 | 676.436 | 4,033 | `4957839bd72f6645` |
| Q04 | S1 | 543.078 | 568.906 | 573.233 | 613.671 | 21.969 | 0.153 | 643.174 | 3,990 | `4957839bd72f6645` |
| Q04 | S2 | 529.816 | 571.517 | 594.811 | 726.803 | 64.751 | 0.719 | 637.887 | 3,345 | `4957839bd72f6645` |
| Q04 | S3 | 0.977 | 1.305 | 1.310 | 1.531 | 0.158 | 0.084 | 0.131 | 3 | `4957839bd72f6645` |
| Q05 | S0 | 11.761 | 12.551 | 13.114 | 15.519 | 1.234 | 0.153 | 14.642 | 4,034 | `368b0ba5994eb947` |
| Q05 | S1 | 1.225 | 1.466 | 1.481 | 1.720 | 0.141 | 0.156 | 0.421 | 12 | `368b0ba5994eb947` |
| Q05 | S2 | 1.155 | 1.398 | 1.426 | 1.650 | 0.161 | 0.181 | 0.425 | 12 | `368b0ba5994eb947` |
| Q05 | S3 | 1.191 | 1.436 | 1.466 | 1.742 | 0.179 | 0.210 | 0.438 | 12 | `368b0ba5994eb947` |
| Q06 | S0 | 35.048 | 37.410 | 38.222 | 44.029 | 3.229 | 0.098 | 45.098 | 1,280 | `ac048565f5512e16` |
| Q06 | S1 | 36.287 | 45.257 | 49.359 | 76.008 | 12.315 | 0.108 | 49.697 | 1,268 | `ac048565f5512e16` |
| Q06 | S2 | 38.603 | 41.173 | 43.010 | 49.499 | 4.925 | 0.105 | 47.866 | 1,268 | `ac048565f5512e16` |
| Q06 | S3 | 0.538 | 0.845 | 1.054 | 2.147 | 0.835 | 0.063 | 0.187 | 8 | `ac048565f5512e16` |
| Q07 | S0 | 16.154 | 17.574 | 17.831 | 18.909 | 0.990 | 0.168 | 19.463 | 1,281 | `9072b20aa15e3234` |
| Q07 | S1 | 9.739 | 10.919 | 11.372 | 13.237 | 1.212 | 0.195 | 12.991 | 199 | `9072b20aa15e3234` |
| Q07 | S2 | 10.317 | 12.343 | 12.821 | 16.824 | 1.882 | 0.221 | 16.053 | 199 | `9072b20aa15e3234` |
| Q07 | S3 | 0.897 | 1.388 | 1.420 | 1.849 | 0.317 | 0.130 | 0.210 | 4 | `9072b20aa15e3234` |
| Q08 | S0 | 11.740 | 15.985 | 17.794 | 26.187 | 5.130 | 0.333 | 17.231 | 1,286 | `cd156f34ba8abc9f` |
| Q08 | S1 | 1.244 | 1.786 | 1.854 | 2.652 | 0.450 | 0.217 | 0.098 | 13 | `cd156f34ba8abc9f` |
| Q08 | S2 | 0.781 | 1.078 | 1.205 | 1.747 | 0.295 | 0.294 | 0.113 | 13 | `cd156f34ba8abc9f` |
| Q08 | S3 | 0.837 | 1.061 | 1.096 | 1.342 | 0.165 | 0.165 | 0.068 | 13 | `cd156f34ba8abc9f` |

---

## 4. Full Write Overhead & Concurrency Tables (`S0`–`S3`)

### Write Overhead (`write_overhead.csv`)
| Stage | Operation | Runs | Min (ms) | Median (ms) | Mean (ms) | P95 (ms) |
|---|---|---:|---:|---:|---:|---:|
| S0 | `checkin_checkout_tx` | 20 | 2.613 | 3.350 | 3.490 | 4.437 |
| S0 | `invoice_payment_sp` | 15 | 5.859 | 6.706 | 7.014 | 8.841 |
| S1 | `checkin_checkout_tx` | 20 | 2.463 | 3.637 | 4.135 | 6.064 |
| S1 | `invoice_payment_sp` | 15 | 5.715 | 6.056 | 6.513 | 8.374 |
| S2 | `checkin_checkout_tx` | 20 | 1.771 | 2.475 | 2.501 | 3.155 |
| S2 | `invoice_payment_sp` | 15 | 5.781 | 6.849 | 7.546 | 10.354 |
| S3 | `checkin_checkout_tx` | 20 | 2.446 | 3.368 | 3.473 | 4.204 |
| S3 | `invoice_payment_sp` | 15 | 5.296 | 6.355 | 6.889 | 9.322 |
| S3 | `mv_refresh_concurrently` | 3 | 795.588 | 804.908 | 810.034 | 827.135 |

### Concurrency (`concurrency_results.csv` — `0` errors, `0` deadlocks across all 40 runs)
| Stage | Workload | Clients | TPS | P50 (ms) | P95 (ms) | P99 (ms) | Business Rollbacks |
|---|---|---:|---:|---:|---:|---:|---:|
| S0 | `single_branch_CN01` | 1 / 5 / 10 / 25 / 50 | 66.55 / 106.28 / 94.02 / 79.71 / 101.63 | 10.33 / 32.40 / 74.61 / 250.35 / 389.11 | 14.24 / 46.73 / 117.62 / 372.65 / 612.30 | 14.59 / 47.06 / 117.72 / 383.98 / 627.48 | 1 / 6 / 11 / 27 / 55 |
| S0 | `multi_branch_12` | 1 / 5 / 10 / 25 / 50 | 71.12 / 182.98 / 317.15 / 333.82 / 392.80 | 9.54 / 10.77 / 13.16 / 34.27 / 59.12 | 13.07 / 15.59 / 22.78 / 54.74 / 92.28 | 13.38 / 16.04 / 24.94 / 58.03 / 99.83 | 1 / 6 / 11 / 27 / 55 |
| S1 | `single_branch_CN01` | 1 / 5 / 10 / 25 / 50 | 81.67 / 171.96 / 185.87 / 200.74 / 195.40 | 7.27 / 19.53 / 41.16 / 94.70 / 200.81 | 11.13 / 32.15 / 61.48 / 153.19 / 321.46 | 11.47 / 34.50 / 64.92 / 159.28 / 331.92 | 1 / 6 / 11 / 27 / 55 |
| S1 | `multi_branch_12` | 1 / 5 / 10 / 25 / 50 | 51.69 / 202.17 / 373.21 / 502.42 / 513.23 | 6.76 / 4.71 / 4.72 / 17.46 / 42.11 | 10.16 / 14.56 / 15.73 / 37.37 / 82.60 | 10.46 / 14.66 / 17.24 / 44.83 / 101.11 | 1 / 6 / 11 / 27 / 55 |
| S2 | `single_branch_CN01` | 1 / 5 / 10 / 25 / 50 | 72.15 / 132.03 / 124.71 / 117.46 / 114.42 | 9.32 / 27.27 / 61.20 / 161.17 / 326.82 | 10.89 / 34.02 / 72.66 / 219.82 / 494.04 | 11.03 / 35.57 / 77.09 / 222.63 / 495.85 | 0 / 2 / 2 / 4 / 10 |
| S2 | `multi_branch_12` | 1 / 5 / 10 / 25 / 50 | 36.05 / 262.22 / 342.39 / 391.07 / 449.13 | 11.03 / 10.44 / 11.02 / 25.90 / 44.34 | 13.73 / 13.81 / 17.93 / 40.06 / 86.24 | 13.97 / 13.81 / 19.33 / 40.38 / 97.02 | 0 / 2 / 2 / 4 / 10 |
| S3 | `single_branch_CN01` | 1 / 5 / 10 / 25 / 50 | 47.75 / 139.63 / 136.99 / 141.24 / 136.35 | 8.16 / 21.97 / 51.50 / 132.23 / 270.90 | 9.76 / 29.19 / 67.51 / 171.76 / 375.15 | 9.91 / 29.95 / 70.61 / 175.45 / 382.77 | 0 / 2 / 2 / 4 / 10 |
| S3 | `multi_branch_12` | 1 / 5 / 10 / 25 / 50 | 63.82 / 188.75 / 311.29 / 495.19 / 468.19 | 9.85 / 8.13 / 10.60 / 20.10 / 44.63 | 11.98 / 13.39 / 15.77 / 35.22 / 73.68 | 12.17 / 14.23 / 16.11 / 36.41 / 81.62 | 0 / 2 / 2 / 4 / 10 |

---

## 5. Concurrent Idempotency, Storage Trade-off & P95 Limits
- **Concurrent Checkout Same Idempotency Key (10 threads):** `1` invoice created (`HD_CIDEMP_*`), `9` replayed, `hoa_don_count = 1`.
- **Storage Trade-off (`S0` → `S3`):** `134.67 MB` → `227.76 MB` (**`+69.12%`**, primarily from S1 B-Tree indexes `+50.40 MB` and S2 monthly `CHECK_IN` partitions + `CHECK_IN_GLOBAL_ID`).
- **50-Client `P95` Latency Limit:** Single-branch `CN01` saturation reaches `P95 = 375.147 ms` at 50 clients due to branch-level contention, whereas 12-branch distributed workload keeps `P95 = 73.676 ms` (**5.09× lower P95**).

---

## 6. Preservation & Staging Hygiene
- `fitnesslife_dev` and historical `database/benchmark/results/final/` remain 100% unaltered.
- `git diff --check` passed cleanly; zero `.env`, database dumps, or credentials in staging.

