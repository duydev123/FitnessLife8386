# Database Regression Test Report (After Remediation)

**Branch:** `fix/database-integration`  
**PostgreSQL:** Docker `postgres:16` (`PostgreSQL 16.16`, `127.0.0.1:5434`)  
**Execution Flag:** `ON_ERROR_STOP=1`

---

## 1. Unit, Trigger & Concurrency Regression (`fitnesslife_repro_unit`)
| Test Suite / Case | Result | Evidence |
|---|---|---|
| `database/table.sql` | **PASS** | 17 tables created cleanly |
| `database/step3_hoadon_hang.sql` | **PASS** | All functions/triggers + idempotent `SoBuoiPT`/`SoBuoiConLai` guards created |
| `database/step3_vd02_vd05.sql` | **PASS** | `btree_gist`, `ex_lichhenpt_overbooking`, PT triggers & SPs created |
| `database/test_step3_hoadon_hang.sql` | **PASS** | All 12 assertions (`1A`–`6B`) passed |
| `database/step6_test_data.sql` | **PASS** | Executed on isolated unit DB (`TRUNCATE ... CASCADE`) |
| `DB-01.1` 12-session PT activation via `HOA_DON` | **PASS** | `DK_DB01` activated with `SoBuoiConLai = 12` |
| `DB-01.2` Valid PT booking & completion | **PASS** | `sp_dat_lich_hen_pt` succeeded; completion decremented `SoBuoiConLai` (`12 -> 11`) |
| `DB-01.3` Repeated payment/update on `HOA_DON` | **PASS** | `SoBuoiConLai` remained `11` (not reset to `12`) |
| `DB-01.4` Concurrent PT booking (2 threads, same slot) | **PASS** | `1 OK`, `1 ERR: PT NV001 đã có lịch trong khung giờ 14:00:00-15:00:00` |
| `DB-02.1` Prior-year (`2024`) paid invoice | **PASS** | `TongChiTieuNam` unchanged (`5000000.00`), `DiemTichLuy` +120, tier unchanged (`SILVER`) |
| `DB-02.2` Current-year paid invoice (`10,000,000`) | **PASS** | `TongChiTieuNam` updated to `15000000.00`, tier upgraded to `GOLD` |
| `DB-02.3` Current-year invoice cancellation | **PASS** | `TongChiTieuNam` reverted to `5000000.00`, tier reverted to `SILVER` |

---

## 2. Step 5 Optimization & Rollback Regression (`fitnesslife_fix_utc`)
| Script / Check | Result | Evidence |
|---|---|---|
| `01_index_inventory.sql` | **PASS** | 31 index rows returned (`0` ambiguous column errors) |
| `02_create_indexes.sql` | **PASS** | 5 partial/covering indexes created |
| `03_partition_check_in.sql` | **PASS** | `CHECK_IN migration verified: 350000 rows, checksum=41928804125, global_id_count=350000` |
| `05_reporting_views.sql` & `06_refresh_summary.sql` | **PASS** | MVs created and refreshed (`469.849 ms` + `121.652 ms`) |
| `07_partition_maintenance.sql` | **PASS** | Partition maintenance functions & global ID truncate guard created |
| `tests/regression_test.sql` | **PASS (6/6)** | `test_checkin_count` (`350000`), `test_mv_checkin_consistency` (`0`), `test_mv_revenue_consistency` (`0`), `test_checkin_valid`, `test_checkin_invalid_member`, `test_default_partition_routing` |
| `08_rollback.sql` | **PASS** | Cleanly removed Step 5 objects while preserving all `CHECK_IN` rows and `ex_lichhenpt_overbooking` |

