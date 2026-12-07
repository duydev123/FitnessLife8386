# Independent Business Database Review (Phase 2.3.1)

**Branch Reviewed:** `fix/database-integration` (vs `origin/main` `85d3b15`)  
**PostgreSQL Environment:** Isolated Docker `postgres:16` (`PostgreSQL 16.16`, `127.0.0.1:5434`)  
**Verdict:** **`APPROVE WITH CONDITIONS`**

---

## 1. Executive Summary
All core database remediations (`DB-01`, `DB-02`, `DB-06`, `DB-07`, `REV-01`–`REV-03`) and approved Phase 2.3 business procedures (`DEC-01`–`DEC-06`) passed adversarial functional, concurrency, deadlock, check-in, invoice, and stock-transfer tests. Two non-blocking hardening conditions (`SEC-01` and `PART-01`) should be addressed before production deployment.

---

## 2. Review Findings (Ordered by Severity)

### SEC-01 — Custom Session GUC Guard Can Be Spoofed by Roles With `UPDATE` Privileges
- **Severity:** **Medium**
- **File & Line:** `database/step7_inventory_procedures.sql#L20`, `#L186`
- **Reproducible Evidence (`fitnesslife_p231_adv`):**
  - `trg_hd_yeu_cau_sp_kho` and `trg_pck_bao_ve_trang_thai` rely on `current_setting('app.via_invoice_proc', true) = 'on'` and `current_setting('app.via_transfer_proc', true) = 'on'`.
  - In PostgreSQL, any role with `UPDATE` privilege on `HOA_DON` (and `HOI_VIEN` for the `AFTER` trigger) or `PHIEU_CHUYEN_KHO` can execute `SET LOCAL app.via_invoice_proc = 'on'` in a raw SQL session.
- **Affected Owner:** Backend + Database Team
- **Recommended Fix:** Mark `sp_thanh_toan_hoa_don`, `sp_huy_hoa_don`, `sp_xuat_phieu_chuyen_kho`, `sp_nhan_phieu_chuyen_kho`, and `sp_huy_phieu_chuyen_kho` as `SECURITY DEFINER` (with `SET search_path = public, pg_temp`), and `REVOKE UPDATE(TrangThai)` on `HOA_DON` / `PHIEU_CHUYEN_KHO` from the application DB role.
- **Acceptance Criteria:** Application DB role can only change invoice/transfer status through the official stored procedures; direct `SET LOCAL` + `UPDATE` fails with permission denied.

### PART-01 — `DETACH` / `DROP` of Old Partitions With Stale Open Sessions
- **Severity:** **Medium**
- **File & Line:** `database/step5_optimization/07_partition_maintenance.sql` & `database/step7_branch_checkin.sql#L118-L137`
- **Evidence:** PostgreSQL `DROP TABLE` / `DETACH PARTITION` does not fire `AFTER DELETE` row triggers. If a monthly partition still contains an unclosed stale session (`ThoiGianRa IS NULL`) when dropped/detached, `CHECK_IN_ACTIVE` would retain an orphan entry.
- **Affected Owner:** Hoàng + Database Team
- **Recommended Fix:** In `fn_hoang_xoa_partition_cu` (before `DETACH` / `DROP`), verify `NOT EXISTS (SELECT 1 FROM <partition> WHERE ThoiGianRa IS NULL)` (or raise an explicit error requiring stale-session resolution first).
- **Acceptance Criteria:** Attempting to drop/detach a partition containing `ThoiGianRa IS NULL` raises a clear error; `CHECK_IN_ACTIVE` never drifts from `CHECK_IN`.

---

## 3. Verified Passing Adversarial Scenarios (`fitnesslife_p231_adv` & `fitnesslife_p23_bench`)
- **Check-in / Check-out**: Check-out after closing (`23:30:00`) **PASS**; capacity reduction while checked in (`200 -> 1` with 2 active members, 3rd blocked with `BRANCH_FULL`) **PASS**; direct SQL `CHECK_IN` `INSERT`/`DELETE` syncs `CHECK_IN_ACTIVE` and blocks duplicate open sessions **PASS**.
- **Invoice & Inventory**: Concurrent same-invoice payment (`1 PAID`, `1 rejected`) **PASS**; concurrent sale vs transfer dispatch (`1 OK`, `1 ERR`, `TON_KHO` conserved) **PASS**; direct SQL payment bypass blocked **PASS**.
- **Stock Transfers**: Reverse-order concurrent transfer dispatches (`PCK_D1: SP01, SP02` vs `PCK_D2: SP02, SP01`) completed with **0 deadlocks** **PASS**.
- **Benchmark Review**: Official `sp_checkin` (`median 5.719 ms`, `p95 9.527 ms`) and `sp_checkout` (`median 5.463 ms`, `p95 10.084 ms`) + 16-worker concurrent `sp_checkin` (`400/400` OK, `1,420.36 TPS`, `median 8.834 ms`, `p95 18.992 ms`, `0%` error) measured on partitioned `350,420`-row `CHECK_IN` with `100%` `CHECK_IN_ACTIVE` and `CHECK_IN_GLOBAL_ID` parity. *(Note: Docker 12-CPU / 7.6 GiB local measurements are not production SLA guarantees.)*

