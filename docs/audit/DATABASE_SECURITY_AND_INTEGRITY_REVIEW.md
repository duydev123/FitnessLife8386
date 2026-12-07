# Database Security & Integrity Review

**Branch:** `fix/database-integration`  
**PostgreSQL:** `16.16` (Docker `fitnesslife-postgres-audit`)

---

## 1. Privilege & Trigger Bypass Analysis
- **Test Executed (`fitnesslife_p231_adv`)**: Created non-superuser role `app_tester` with `SELECT, UPDATE ON HOA_DON` and `SELECT ON CHI_TIET_SAN_PHAM`, then executed `SET LOCAL app.via_invoice_proc = 'on'; UPDATE HOA_DON SET TrangThai = 'Đã thanh toán' ...`.
- **Observed Result**: Blocked in this test only because `app_tester` lacked `UPDATE` on `HOI_VIEN` (which `fn_capnhat_diem_hang_hoivien()` updates as `SECURITY INVOKER`).
- **Residual Risk (`SEC-01`)**: An application role that *does* have `UPDATE` on `HOI_VIEN` and `HOA_DON` could set `app.via_invoice_proc = 'on'` or `app.via_transfer_proc = 'on'` to bypass `TON_KHO` deduction.
- **Mitigation**: Convert Step 7 payment/cancellation/transfer procedures to `SECURITY DEFINER` (`SET search_path = public, pg_temp`) and `REVOKE UPDATE(TrangThai)` on `HOA_DON` and `PHIEU_CHUYEN_KHO` from the application DB role.

## 2. Data Integrity Guarantees Verified
| Invariant | Enforcement Mechanism | Verified |
|---|---|---|
| One open check-in per member | `CHECK_IN_ACTIVE(MaHoiVien PK)` + `CHECK_IN` sync triggers + `CHECKIN_HV` advisory lock | **PASS** |
| Branch capacity never exceeded | `CHECKIN_CN` advisory lock + `COUNT(*) < CHI_NHANH.SucChua` | **PASS** |
| Paid invoice financial immutability | `trg_hd_bao_ve_da_thanh_toan` + `trg_ctsp_bao_ve_hd` + `trg_ctdv_bao_ve_hd` (`OLD` + `NEW`) | **PASS** |
| PT package ownership & no overbooking | `trg_lhpt_kiem_tra_goi_pt` + `sp_dat_lich_hen_pt` (`FOR UPDATE OF dkg`) + `ex_lichhenpt_overbooking` | **PASS** |
| Non-negative inventory & zero deadlocks | `TON_KHO.SoLuongTon >= 0` + deterministic `ORDER BY MaSanPham ASC` `FOR UPDATE` locking | **PASS** |

