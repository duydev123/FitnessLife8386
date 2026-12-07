# Final Core Database Regression Report (Phase 2.2.2)

**Branch:** `fix/database-integration`  
**PostgreSQL:** Isolated Docker `postgres:16` (`PostgreSQL 16.16`, `127.0.0.1:5434`)

---

## 1. Unit, Lifecycle, Concurrency & Rollover Tests (`fitnesslife_p222_unit`)
| Test Case | Result | Evidence |
|---|---|---|
| `table.sql` + `step3_hoadon_hang.sql` + `step3_vd02_vd05.sql` | **PASS** | 17 tables, 12 user triggers, `ex_lichhenpt_overbooking`, `MaDangKy` FK |
| `test_step3_hoadon_hang.sql` (12 assertions) | **PASS** | `1A`–`6B` all passed |
| `step6_test_data.sql` | **PASS** | Cleanly seeded unit fixtures |
| `REV-01.1` Multi-package exact `MaDangKy` binding | **PASS** | `[('LH_M1', 'DK_M1'), ('LH_M2', 'DK_M2')]` (did not overbook 1-session `DK_M1`) |
| `REV-01.2` Exact package session deduction | **PASS** | Completing `LH_M2` deducted `DK_M2` (`12->11`), leaving `DK_M1 = 1` |
| `REV-01.3` Depletion to `0` | **PASS** | Completing `LH_M1` set `DK_M1 = 0` |
| `REV-01.4` Concurrent 1-session PT booking (2 threads) | **PASS** | `1 OK`, `1 ERR: Hội viên HV001 không có gói PT 1-1 còn buổi trong thời gian này` |
| `REV-02` Paid invoice immutability (5 mutation vectors) | **PASS** | Blocked `GiamGia`, `NgayLap`, `TrangThai` revert, `CHI_TIET_DICH_VU` insert & delete |
| `REV-03.1` Direct paid `HOA_DON` + `DANG_KY_GOI` auto-activation | **PASS** | Activated `('Đang hiệu lực', 12)` |
| `REV-03.2` `DANG_KY_GOI` on cancelled `HOA_DON` | **PASS** | Rejected |
| Rollover (`fn_dong_bo_tong_chi_tieu_nam(2027)` & current year) | **PASS** | Reset `TongChiTieuNam=0` preserving `MaHang=GOLD` & `DiemTichLuy=115`; restored `11500000.00` |

---

## 2. Dual-Timezone Seed Integrity & Step 5 Optimization (`fitnesslife_p222_utc` & `fitnesslife_p222_vn`)
| Check | `fitnesslife_p222_utc` (UTC) | `fitnesslife_p222_vn` (`Asia/Ho_Chi_Minh`) |
|---|---|---|
| Total seeded rows | `779,491` (**PASS**) | `779,487` (**PASS**) |
| `lhpt_without_madangky` | `0` (**PASS**) | `0` (**PASS**) |
| `pt_session_mismatch` (`SoBuoiConLai <> SoBuoiPT - completed`) | `0` (**PASS**) | `0` (**PASS**) |
| `pt_overbooked_packages` | `0` (**PASS**) | `0` (**PASS**) |
| Overlapping `CHECK_IN` sessions (same member) | `0` (**PASS**) | `0` (**PASS**) |
| Overlapping PT appointments / `LICH_SU_CONG_TAC` | `0` / `0` (**PASS**) | `0` / `0` (**PASS**) |
| Invoice `TongTien` / `TongChiTieuNam` / negative `TON_KHO` | `0` / `0` / `0` (**PASS**) | `0` / `0` / `0` (**PASS**) |
| Step 5 (`01`–`07`, `regression_test.sql` 6/6, `08_rollback.sql`) | **PASS** (MV refresh `325.4ms` + `93.1ms`) | — |

