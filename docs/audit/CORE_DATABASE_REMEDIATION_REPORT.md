# Core Database Remediation Report (Phase 2.2)

**Branch:** `fix/database-integration` (from `origin/main` `85d3b15`)  
**PostgreSQL Environment:** Isolated Docker `postgres:16` (`PostgreSQL 16.16`, `127.0.0.1:5434`)  
**Status:** Core defects `DB-01`, `DB-02`, `DB-06`, and `DB-07` resolved and verified.

---

## 1. Remediated Defects Summary

| Finding | File Modified | Summary of Fix | Verification |
|---|---|---|---|
| **DB-01** | `database/step3_hoadon_hang.sql` | Added idempotent `SoBuoiPT` / `SoBuoiConLai` column guards and updated `fn_kich_hoat_dangkygoi_sau_thanh_toan()` to initialize `SoBuoiConLai := COALESCE(GOI_DICH_VU.SoBuoiPT, 0)` when transitioning `'Chờ thanh toán' -> 'Đang hiệu lực'`. | **PASS** (12-session PT package -> `12`, booking -> `11`, repeat update keeps `11`, concurrent booking `1 OK / 1 rejected`) |
| **DB-02** | `database/step3_hoadon_hang.sql` | Updated `fn_capnhat_diem_hang_hoivien()` so `TongChiTieuNam` only adds/subtracts `ThanhTien` when `EXTRACT(YEAR FROM NgayLap) = EXTRACT(YEAR FROM CURRENT_DATE)`. Preserved cumulative `DiemTichLuy` and tier evaluation without inventing unapproved downgrade/expiration policies. | **PASS** (2024 invoice excluded from `TongChiTieuNam`; current-year invoice & cancellation recalculate accurately) |
| **DB-06** | `database/step4_seed_data.py` | Synced seed clock (`NOW`, `TODAY`, `CURRENT_YEAR`) from PostgreSQL `SELECT CURRENT_TIMESTAMP::timestamp(0);`; populated `GOI_DICH_VU.SoBuoiPT` and `DANG_KY_GOI.SoBuoiConLai`; eliminated overlapping `CHECK_IN` sessions by assigning distinct sorted dates per member with open sessions (`ThoiGianRa IS NULL`) restricted to `TODAY`. | **PASS** in both `UTC` (`779,521` rows) and `Asia/Ho_Chi_Minh` (`779,509` rows) with `0` overlapping `CHECK_IN` sessions |
| **DB-07** | `database/step5_optimization/01_index_inventory.sql` | Qualified `i.schemaname`, `i.tablename`, `i.indexname`, `s.indexrelid`, `i.indexdef`, and `s.schemaname = i.schemaname`. | **PASS** (31 rows returned with `ON_ERROR_STOP=1`) |

---

## 2. Remaining Blockers (Require Team Approval — Not Implemented)
See [DATABASE_BUSINESS_DECISIONS.md](./DATABASE_BUSINESS_DECISIONS.md) for decisions required before backend/UI Phase 2 implementation:
- `DB-03`: Authentication schema (`TAI_KHOAN`, `OAUTH_LIEN_KET`, `TOKEN_XAC_THUC`, `THIET_BI_KIOSK`).
- `DB-04`: Official `CHI_NHANH.SucChua` column.
- `DB-05`: Official Check-in / Check-out logic & one-open-session policy.
- `BL-INV`: Inventory deduction on product sales & stock transfer movement.

