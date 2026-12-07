# Database Remediation Plan

**Audit Branch:** `audit/database-integration` (`origin/main` `85d3b15`)  
**Status:** Ready for team approval before applying fixes.

| Priority | Finding ID | Severity | Summary & Target | Suggested Owner | Acceptance Criteria |
|---|---|---|---|---|---|
| **P0** | **DB-03** | **Critical** | Approve & migrate dedicated authentication tables (`TAI_KHOAN`, `OAUTH_LIEN_KET`, `TOKEN_XAC_THUC`, `THIET_BI_KIOSK`) per `docs/AUTH_SCHEMA_PROPOSAL.md`. | Duy + DB/Backend Team | All 5 roles + Kiosk device auth supported without mutating `HOI_VIEN`/`NHAN_VIEN` domain columns. |
| **P1** | **DB-01** | **High** | Initialize `DANG_KY_GOI.SoBuoiConLai := COALESCE(GOI_DICH_VU.SoBuoiPT, 0)` in `fn_kich_hoat_dangkygoi_sau_thanh_toan()` (`database/step3_hoadon_hang.sql#L291-L323`). | Huy + Khánh | Paying a 12-session PT invoice activates `DANG_KY_GOI` with `SoBuoiConLai = 12`; repeated updates do not reset consumed sessions. |
| **P1** | **DB-05** | **High** | Implement official Check-in / Check-out transaction (opening hours, branch status, active package, duplicate open-session prevention) + partial unique index after cleaning `17,677` open / `42,898` overlapping seed check-ins. | Backend + DB Team | Concurrent check-ins cannot create duplicate open sessions; check-out closes open session cleanly. |
| **P2** | **DB-02** | **Medium** | Filter `TongChiTieuNam` updates in `fn_capnhat_diem_hang_hoivien()` (`database/step3_hoadon_hang.sql#L220-L265`) by `EXTRACT(YEAR FROM NEW.NgayLap) = EXTRACT(YEAR FROM CURRENT_DATE)`. | Huy | Prior-year invoices do not inflate current-year `TongChiTieuNam`. |
| **P2** | **DB-04** | **Medium** | Add `SucChua INTEGER NOT NULL DEFAULT 200 CHECK (SucChua > 0)` to `CHI_NHANH` (`database/table.sql#L23-L33`) and retire `HOANG_TEMP_SUC_CHUA_CHI_NHANH`. | Duy + Hoàng | Branch occupancy queries read directly from `CHI_NHANH.SucChua`. |
| **P2** | **DB-06** | **Medium** | Fix `database/step4_seed_data.py` timezone handling (fails on UTC PG), populate `SoBuoiPT`/`SoBuoiConLai`, and deduplicate overlapping `CHECK_IN` sessions. | Huy + Khánh | `step4_seed_data.py` runs cleanly on UTC PG16 with `0` overlapping `CHECK_IN` sessions. |
| **P3** | **BL-INV** | **Medium** | Implement atomic `TON_KHO` deduction on POS product sales and stock movement on `PHIEU_CHUYEN_KHO` completion. | Backend Team | `TON_KHO.SoLuongTon` never goes negative and updates atomically inside `withTransaction`. |
| **P3** | **DB-07** | **Low** | Qualify `i.schemaname` in `database/step5_optimization/01_index_inventory.sql#L2-L15`. | Hoàng | `01_index_inventory.sql` runs cleanly with `ON_ERROR_STOP=1`. |
