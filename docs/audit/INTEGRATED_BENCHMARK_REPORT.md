# Integrated Benchmark Report (`S0` – `S3`)

**Audit Branch:** `audit/database-integration` (`origin/main` `85d3b15`)  
**Environment:** Docker `postgres:16` (`PostgreSQL 16.16`, `127.0.0.1:5434`), Windows 11 host (12 CPUs, 7.616 GiB RAM)  
**Dataset:** Integrated `779,509` rows (`table.sql` + `step4_seed_data.py` + `step3_hoadon_hang.sql` + `step3_vd02_vd05.sql`)  
**Benchmark-Only Helpers Loaded:** `01_checkin_procedure.sql` (`Q02`), `04_branch_capacity_ref.sql` (`Q05`)

> **Environment Difference Note:** Historical Step 6 benchmarks ran on a native local PostgreSQL instance with 50 concurrent clients; these integrated benchmarks were reproduced fresh on an isolated Docker `postgres:16` container with default container settings and 16 concurrent threads.

---

## 1. Query Performance (`EXPLAIN ANALYZE BUFFERS`, 7 measured runs + 2 warmup)

| Query | `S0` Median (ms) | `S1` Median (ms) | `S2` Median (ms) | `S3` Median (ms) | `S3` p95 (ms) | `S0 -> S3` Speedup | Result Fingerprint (`S0`=`S1`=`S2`=`S3`) |
|---|---|---|---|---|---|---|---|
| `Q01` (Check membership) | `5.973` | `0.054` | `0.057` | `0.044` | `0.064` | **135.8x** | `a98522073026ec05` (**MATCH**) |
| `Q02` (Check-in write tx) | `0.619` | `0.272` | `0.374` | `0.198` | `0.554` | **3.1x** | `WRITE_OK` |
| `Q03` (Check-in history) | `22.999` | `0.100` | `0.105` | `0.101` | `0.111` | **227.7x** | `779b350eb23873f2` (**MATCH**) |
| `Q04` (Monthly check-ins) | `477.430` | `434.287` | `408.104` | `0.076` | `0.078` | **6,282.0x** | `97ea63dbfaa50442` (**MATCH**) |
| `Q05` (Branch occupancy) | `20.055` | `0.641` | `0.661` | `0.553` | `0.596` | **36.3x** | `398d3c3ac0bc4e7a` (**MATCH**) |
| `Q06` (Monthly revenue) | `52.998` | `69.039` | `59.391` | `0.157` | `0.160` | **337.6x** | `e63ed3eced6a4f97` (**MATCH**) |
| `Q07` (Branch revenue) | `18.345` | `16.183` | `19.089` | `0.083` | `0.149` | **221.0x** | `027a28656fc8bb67` (**MATCH**) |
| `Q08` (Member spending) | `8.614` | `0.127` | `0.070` | `0.069` | `0.074` | **124.8x** | `cd156f34ba8abc9f` (**MATCH**) |

### Shared Buffer Hits (`S0 -> S3` Median)
- `Q01`: `865 -> 17` blocks | `Q03`: `4,064 -> 26` blocks | `Q04`: `4,231 -> 4` blocks | `Q05`: `4,035 -> 13` blocks | `Q06`: `1,276 -> 8` blocks | `Q07`: `1,277 -> 4` blocks | `Q08`: `1,281 -> 14` blocks.

---

## 2. Concurrency, Storage, MV Refresh & Rollback
- **Concurrent `Q02` (16 workers x 25 tx = 400 tx)**: **1,766.45 TPS**, median `5.900 ms`, p95 `15.204 ms`, `160` valid check-ins committed, `0` errors.
- **Database Storage (`pg_database_size`)**: `S0`: `131.53 MB` -> `S1`: `181.35 MB` -> `S2`: `223.01 MB` -> `S3`: `223.24 MB`.
- **Materialized View Cost**: Creation (`05_reporting_views.sql`): `733.89 ms`; `REFRESH MATERIALIZED VIEW CONCURRENTLY` (`06_refresh_summary.sql`): `663.45 ms`.
- **Rollback (`08_rollback.sql`)**: Executed with `ON_ERROR_STOP=1`, exit code `0`. Preserved all `350,160` rows in `CHECK_IN` and preserved `ex_lichhenpt_overbooking` on `LICH_HEN_PT`.
- **Step 5 Defect**: `01_index_inventory.sql` failed with `ERROR: column reference "schemaname" is ambiguous` (`DB-07`).
