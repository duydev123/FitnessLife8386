# FitnessLife8386 — System Requirements

## 1. Overview
FitnessLife8386 is a multi-branch gym management platform supporting five user roles plus a dedicated self-service Kiosk terminal:
1. **Member (`member`)**: View membership tier (`HANG_HOI_VIEN`), accumulated points, annual spending, active packages (`DANG_KY_GOI`), book 1-1 PT sessions (`LICH_HEN_PT`), browse/purchase service packages, and review check-in/invoice history.
2. **Front Desk / Sales (`front_desk`)**: Register and look up members (`HOI_VIEN`), process POS invoices (`HOA_DON`, `CHI_TIET_DICH_VU`, `CHI_TIET_SAN_PHAM`), manage desk check-ins/check-outs (`CHECK_IN`), and monitor current branch occupancy.
3. **Personal Trainer (`personal_trainer`)**: Manage weekly working schedules (`LICH_LAM_VIEC_PT`), view assigned 1-1 PT appointments (`LICH_HEN_PT`), mark sessions completed, and review member ratings/feedback.
4. **Branch Manager (`branch_manager`)**: Monitor branch KPIs and revenue, manage branch staff and work history (`NHAN_VIEN`, `LICH_SU_CONG_TAC`), manage branch inventory and stock transfers (`TON_KHO`, `PHIEU_CHUYEN_KHO`), and oversee invoice cancellations.
5. **Headquarters (`headquarters`)**: Cross-branch executive reporting (`mv_doanh_thu_thang_chinhanh`, `mv_thong_ke_checkin_thang`), global catalog management (`CHI_NHANH`, `GOI_DICH_VU`, `SAN_PHAM`, `HANG_HOI_VIEN`), and cross-branch operational oversight.
6. **Kiosk (`kiosk`)**: Dedicated branch-scoped terminal for fast member check-in/check-out (`< 50 ms` DB latency target).

## 2. Proposed Authentication & Identity Requirements (Phase 2+)
See [AUTH_SCHEMA_PROPOSAL.md](./AUTH_SCHEMA_PROPOSAL.md) for the proposed dedicated authentication schema (pending team approval):
- Public member registration with email/password and Google OAuth.
- Email verification, forgot password, and single-use password reset flows.
- Existing walk-in member account linking (`HOI_VIEN` -> `TAI_KHOAN`).
- Internally provisioned staff accounts (`NHAN_VIEN` + `headquarters`) with RBAC and branch-level scoping.
- Separately authorized Kiosk devices bound to a specific `CHI_NHANH`.

## 3. Non-Functional Requirements
- **Single Frontend**: One unified React + TypeScript application (`client/`) with role-based routing and access control.
- **Modular Backend**: Express + TypeScript Modular Monolith (`server/`) with centralized auth, RBAC, branch-level scoping, Zod validation, and error handling.
- **Database Integrity**: Reuse all existing PostgreSQL 16 tables, `CHECK` constraints, foreign keys, triggers, functions, and Step 5 optimization artifacts without duplication.
- **Security**: No hardcoded secrets; JWT-based authentication; strict branch-level authorization for branch-scoped roles (`front_desk`, `personal_trainer`, `branch_manager`, `kiosk`).

