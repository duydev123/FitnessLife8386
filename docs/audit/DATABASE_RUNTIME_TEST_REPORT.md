# Database Runtime Test Report

**Audit Branch:** `audit/database-integration` (`origin/main` `85d3b15`)  
**Environment:** Isolated Docker `postgres:16` (`PostgreSQL 16.16` on Debian x86_64)  
**Container:** `fitnesslife-postgres-audit` (`127.0.0.1:5434 -> 5432`, volume `fitnesslife_audit_pgdata`, `--restart no`, `UTF8`)  
**Host Resources:** Windows 11, Docker Engine 29.4.3 (12 CPUs, 7.616 GiB RAM)

---

## 1. Reproducible Isolated Docker Startup (No Secrets)
```powershell
# Generate a local password and store in an ignored local env file (never commit)
docker run -d --name fitnesslife-postgres-audit --restart no `
  -p 127.0.0.1:5434:5432 `
  -e POSTGRES_USER=fitnesslife `
  -e POSTGRES_PASSWORD="<LOCAL_STRONG_PASSWORD>" `
  -e POSTGRES_DB=fitnesslife_audit `
  -e POSTGRES_INITDB_ARGS="--encoding=UTF8 --locale=C.UTF-8" `
  -v fitnesslife_audit_pgdata:/var/lib/postgresql/data `
  --health-cmd="pg_isready -U fitnesslife -d fitnesslife_audit" `
  --health-interval=5s --health-timeout=5s --health-retries=10 `
  postgres:16
```

## 2. Connectivity & Capability Checks
| Check | Result | Evidence |
|---|---|---|
| Container health (`pg_isready`) | **PASS** | `Up (healthy)` on `127.0.0.1:5434` |
| PostgreSQL version & encoding | **PASS** | `PostgreSQL 16.16`, `UTF8` |
| `CREATE DATABASE` / `DROP DATABASE` | **PASS** | Created & dropped `fitnesslife_verify_tmp` |
| `btree_gist` extension & `BEGIN/ROLLBACK` | **PASS** | `TX_AND_EXT_OK` |
| Host `psql` & Python `psycopg2` | **PASS** | `PYTHON_PSYCOPG2_OK (1,)` |

---

## 3. Script Execution Results (`ON_ERROR_STOP=1`)

### A. Isolated Unit DB (`fitnesslife_audit_unit`)
| Script / Test | Status | Evidence |
|---|---|---|
| `database/table.sql` | **PASS** | 17 `CREATE TABLE` statements succeeded |
| `database/step3_hoadon_hang.sql` | **PASS** | 7 functions + 6 triggers created |
| `database/step3_vd02_vd05.sql` | **PASS** | `SoBuoiPT`, `SoBuoiConLai`, `btree_gist`, `ex_lichhenpt_overbooking`, 3 triggers, 2 procedures, 1 function created |
| `database/test_step3_hoadon_hang.sql` | **PASS** | All 12 assertions (`1A`–`6B`) passed |
| `database/step6_test_data.sql` | **PASS** | Executed on isolated unit DB (`TRUNCATE ... CASCADE` confirmed destructive; never run on `fitnesslife_audit`) |
| Khánh PT overbooking & commission tests | **PASS** | `LH01` booked, `LH02` overbooking rejected, `LH03` wrong-branch rejected (BR-41), `DK01` decremented `10 -> 9`, `fn_tinh_hoa_hong_pt_thang(5, 2025)` = `50000.00` |
| `DB-01` reproduction | **FAIL (Defect Confirmed)** | Paying `HD_DB01` activated `DK_DB01` with `SoBuoiConLai = 0`; `sp_dat_lich_hen_pt` rejected booking |
| `DB-02` reproduction | **FAIL (Defect Confirmed)** | `2024-06-15` invoice (`12,000,000`) incremented `HV002.TongChiTieuNam` to `17,000,000` and upgraded tier to `GOLD` |

### B. Integrated Seeded DB (`fitnesslife_audit`)
| Script / Step | Status | Evidence |
|---|---|---|
| `database/step4_seed_data.py` (default container UTC) | **FAIL** | `CheckViolation: hoa_don_ngaylap_check` on `HD01512` (`2026-12-07 17:22:30` local UTC+7 > container UTC) |
| `database/step4_seed_data.py` (with DB `timezone = 'Asia/Ho_Chi_Minh'`) | **PASS** | 779,509 rows loaded across 17 tables in 19s |
| `database/step3_hoadon_hang.sql` + `step3_vd02_vd05.sql` (post-seed) | **PASS** | All triggers and `ex_lichhenpt_overbooking` applied cleanly over 75,000 `LICH_HEN_PT` rows |
| `step5_optimization/01_index_inventory.sql` | **FAIL** | `ERROR: column reference "schemaname" is ambiguous` at line 15 |
| `step5_optimization/02_create_indexes.sql` | **PASS** | 5 indexes created |
| `step5_optimization/03_partition_check_in.sql` & `07_partition_maintenance.sql` | **PASS** | `CHECK_IN` partitioned + `CHECK_IN_GLOBAL_ID` trigger active |
| `step5_optimization/05_reporting_views.sql` & `06_refresh_summary.sql` | **PASS** | MVs created (`733.89 ms`) & refreshed concurrently (`663.45 ms`) |
| `step5_optimization/tests/regression_test.sql` (post-concurrency run) | **PARTIAL** | `test_mv_revenue_consistency`, `test_checkin_valid`, `test_checkin_invalid_member`, `test_default_partition_routing` **PASS**; `test_checkin_count` (`350160`) & `test_mv_checkin_consistency` (`diff=16`) failed due to 160 committed concurrency inserts prior to running regression |
| `step5_optimization/08_rollback.sql` | **PASS** | Rolled back Step 5 cleanly; preserved all `350,160` `CHECK_IN` rows and `ex_lichhenpt_overbooking` |
