# Official Check-in & Concurrency Report (Phase 2.3)

**Procedure Measured:** Official `sp_checkin` and `sp_checkout` (`database/step7_branch_checkin.sql`) — *not* temporary `01_checkin_procedure.sql`.  
**Database:** `fitnesslife_p23_bench` (`PostgreSQL 16.16` Docker, `127.0.0.1:5434`, `CHECK_IN` partitioned + `CHECK_IN_GLOBAL_ID` + `CHECK_IN_ACTIVE`, 350,000+ rows).

---

## 1. Latency & Throughput Results
| Workload | Transactions | Success / Errors | Median Latency | p95 Latency | Throughput (TPS) | Target (`p95 < 50 ms`) |
|---|---|---|---|---|---|---|
| Single-thread `sp_checkin` | 20 | 20 / 0 (`0%`) | **`5.719 ms`** | **`9.527 ms`** | — | **PASS** |
| Single-thread `sp_checkout` | 20 | 20 / 0 (`0%`) | **`5.463 ms`** | **`10.084 ms`** | — | **PASS** |
| Concurrent `sp_checkin` (16 workers x 25 distinct members) | 400 | 400 / 0 (`0%`) | **`8.834 ms`** | **`18.992 ms`** | **`1,420.36 TPS`** | **PASS** |

## 2. Concurrency & Race Integrity
- **Last-Capacity Race (`SucChua = 1`, 2 threads)**: `1 CHECKIN_OK`, `1 BRANCH_FULL` (`CHECK_IN_ACTIVE` serialized via branch advisory lock).
- **Registry & Global ID Parity**: `open_ci = 1,250 == check_in_active = 1,250`; `check_in = 350,420 == check_in_global_id = 350,420`.

