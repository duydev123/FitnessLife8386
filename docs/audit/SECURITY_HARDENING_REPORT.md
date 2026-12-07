# Security Hardening Report (`SEC-01`, Phase 2.3.2)

**Branch:** `fix/database-integration`  
**PostgreSQL:** `16.16` (Docker `fitnesslife-postgres-audit`)  
**Script:** `database/step7_security_hardening.sql` + hardened `step7_branch_checkin.sql` & `step7_inventory_procedures.sql`

---

## 1. Security Architecture Implemented
1. **Role Separation (`NOLOGIN`, zero hardcoded passwords)**:
   - `fitnesslife_migrator`: Migration/maintenance role.
   - `fitnesslife_app`: Least-privilege runtime role (`NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, non-owner).
2. **Schema & PUBLIC Lock-Down**:
   - `REVOKE CREATE ON SCHEMA public FROM PUBLIC`
   - `REVOKE ALL ON ALL TABLES/SEQUENCES/FUNCTIONS/PROCEDURES IN SCHEMA public FROM PUBLIC`
3. **`SECURITY DEFINER` With Fixed `search_path`**:
   - `sp_checkin`, `sp_checkout`, `sp_thanh_toan_hoa_don`, `sp_huy_hoa_don`, `sp_tao_phieu_chuyen_kho`, `sp_xuat_phieu_chuyen_kho`, `sp_nhan_phieu_chuyen_kho`, `sp_huy_phieu_chuyen_kho`, and `fn_capnhat_tongtien_hoadon` run as `SECURITY DEFINER SET search_path = public, pg_temp` with schema-qualified `public.` references.
   - Removed reliance on spoofable custom session GUCs (`app.via_invoice_proc`, `app.via_transfer_proc`) as authorization boundaries.

---

## 2. Verification as Restricted `app_runtime_user` (`IN ROLE fitnesslife_app`)
| Test Case | Result |
|---|---|
| `SELECT` on domain tables & authorized POS `sp_thanh_toan_hoa_don` + `sp_huy_hoa_don` | **PASS** |
| Authorized stock transfer (`sp_tao` -> `sp_xuat` -> `sp_nhan`) | **PASS** |
| Authorized `sp_checkin` & `sp_checkout` | **PASS** |
| `CREATE TABLE public.evil_tbl` | **BLOCKED** (`permission denied for schema public`) |
| Direct `UPDATE HOA_DON.TrangThai` | **BLOCKED** |
| Spoofed `SET LOCAL app.via_invoice_proc = 'on'; UPDATE HOA_DON.TrangThai` | **BLOCKED** |
| Direct `INSERT` paid `HOA_DON` | **BLOCKED** |
| Direct `UPDATE TON_KHO` / `PHIEU_CHUYEN_KHO.TrangThai` | **BLOCKED** |
| Direct `DELETE CHECK_IN_ACTIVE` / `INSERT CHECK_IN` | **BLOCKED** |
| Unauthorized `fn_hoang_drop_partition_checkin` | **BLOCKED** |

