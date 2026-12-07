# Partition Maintenance Regression Report (`PART-01`, Phase 2.3.2)

**Branch:** `fix/database-integration`  
**Script:** `database/step5_optimization/07_partition_maintenance.sql`  
**Database:** `fitnesslife_p23_bench` (`PostgreSQL 16.16`, 350,420+ partitioned `CHECK_IN` rows)

---

## 1. Hardening Changes
- `fn_hoang_detach_partition_checkin(DATE)` and `fn_hoang_drop_partition_checkin(DATE)` acquire `LOCK TABLE public.<partition> IN ACCESS EXCLUSIVE MODE` before validating `ThoiGianRa IS NULL` in both the target partition and `CHECK_IN_ACTIVE`.
- Any partition with open sessions raises an exception (`Cannot DETACH/DROP partition ...: N open session(s) ...`) without deleting sessions or fabricating `ThoiGianRa`.
- Explicit semantics: `DETACH` retains the standalone archive table; `DROP` deletes it permanently. Both clean `CHECK_IN_GLOBAL_ID` for `[v_start, v_end)`.
- `REVOKE ALL ... FROM PUBLIC` restricts maintenance functions to owner / `fitnesslife_migrator`.

## 2. Regression & Latency Verification
| Test | Result | Evidence |
|---|---|---|
| `DETACH` partition `check_in_2027_06` with open session | **BLOCKED (PASS)** | `Cannot DETACH partition check_in_2027_06: 1 open session(s) in partition, 1 active registry row(s) exist` |
| `DROP` partition `check_in_2027_06` with open session | **BLOCKED (PASS)** | `Cannot DROP partition check_in_2027_06: 1 open session(s) in partition, 1 active registry row(s) exist` |
| `DETACH` closed `check_in_2027_06` | **PASS** | Table retained standalone (`to_regclass = true`), 1 global ID removed |
| `DROP` closed `check_in_2027_07` | **PASS** | Table dropped (`to_regclass = null`), 1 global ID removed |
| Registry parity (`open_ci == active_reg` & `total_ci == global_id`) | **PASS** | `(1250, 1250, 350420, 350420)` |
| `SECURITY DEFINER sp_checkin` (15 runs) | **PASS** | Median **`6.423 ms`**, p95 **`7.840 ms`** (`< 50 ms`) |
| `SECURITY DEFINER sp_checkout` (15 runs) | **PASS** | Median **`6.172 ms`**, p95 **`12.111 ms`** |
| `test_step3_hoadon_hang.sql` (12 assertions) | **PASS** | All 12 assertions passed |

