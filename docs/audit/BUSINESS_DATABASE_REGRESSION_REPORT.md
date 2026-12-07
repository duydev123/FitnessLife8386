# Business Database Regression Report (Phase 2.3)

**Branch:** `fix/database-integration`  
**PostgreSQL:** Isolated Docker `postgres:16` (`PostgreSQL 16.16`, `127.0.0.1:5434`)

---

## 1. Unit, Lifecycle & Safeguard Tests (`fitnesslife_p23_unit`)
| Test Case | Result | Evidence |
|---|---|---|
| `table.sql` + `step3_*` + `test_step3_hoadon_hang.sql` + `step6_test_data.sql` | **PASS** | All existing assertions passed |
| `step7_branch_checkin.sql` & `step7_inventory_procedures.sql` | **PASS** | All tables, triggers, sequences, and procedures created |
| Task A: `LICH_HEN_PT.MaDangKy` wrong member / non-PT / `NULL` | **PASS** | All 3 invalid inserts rejected by `trg_lhpt_kiem_tra_goi_pt` |
| Check-in: Spa-only pass / Expired package / Inactive branch / Outside hours | **PASS** | Returned `NO_ELIGIBLE_MEMBERSHIP`, `BRANCH_INACTIVE`, `OUTSIDE_OPENING_HOURS` |
| Check-in: Valid check-in + duplicate check-in across branches | **PASS** | Returned `CHECKIN_OK`, then `ALREADY_CHECKED_IN` |
| `CHECK_IN_ACTIVE` direct `DELETE` tampering | **PASS** | Blocked by `trg_protect_checkin_active` (`pg_trigger_depth() < 2`) |
| Check-out & repeated check-out | **PASS** | Returned `CHECKOUT_OK`, then `NO_ACTIVE_SESSION` |
| Last-capacity race (`SucChua = 1`, 2 concurrent members) | **PASS** | `['BRANCH_FULL', 'CHECKIN_OK']` |
| Direct SQL payment bypass on product invoice | **PASS** | Blocked by `trg_hd_yeu_cau_sp_kho` |
| Concurrent invoice payment race (2 invoices x 6 units, stock = 10) | **PASS** | 1 `PAID`, 1 rejected (`còn 4, cần 6`), `TON_KHO = 4` |
| Invoice cancellation with `p_HoanTraKho = TRUE` | **PASS** | Stock restored `4 -> 10` |
| Stock transfer lifecycle (`Tạo -> Xuất -> Nhận` & `Đang chuyển -> Hủy`) | **PASS** | Source deducted on dispatch, dest credited on receipt, edits/invalid transitions blocked |

---

## 2. Partitioned Full-Stack Integration (`fitnesslife_p23_bench`, 779,489 seeded rows)
- `table.sql` -> `step3_*` -> `step4_seed_data.py` -> `step5_optimization` (`02`, `03`, `05`, `07`) -> `step7_branch_checkin.sql` -> `step7_inventory_procedures.sql`: **PASS** (0 errors).
- `CHECK_IN_ACTIVE` backfill registered **`850`** active open sessions; after 420 check-ins/20 check-outs, `open_ci = 1250`, `active_reg = 1250`, `total_ci = 350420`, `global_id = 350420` (**100% parity**).

