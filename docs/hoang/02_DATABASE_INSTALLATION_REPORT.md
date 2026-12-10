# 02 — Database Installation & Verification Report

## 1. Installation Entrypoint Consolidation
- **Primary Entrypoint**: `database/install.sql` (executes Steps 1–10 in canonical order via `\ir` with `\set ON_ERROR_STOP on`).
- **Removed Redundancy**: `database/schema_final.sql` was deleted because maintaining a static 5,000+ line dump alongside modular `step*.sql` scripts creates schema drift risk.
- **Documentation Updated**:
  - `database/readme.md`
  - `docs/audit/DATABASE_INSTALLATION_ORDER.md`
  - Both now document `database/install.sql` for fresh setup, `step*.sql` for upgrades, and `pg_dump --schema-only --no-owner --no-privileges` when a static DDL snapshot is needed for ERD generation.

## 2. Isolated Database Verification
- Verified on Docker PostgreSQL 16.16 (`fitnesslife-postgres-audit`, `127.0.0.1:5434`):
  - `fitnesslife_install_test` created cleanly from `database/install.sql` (`INSTALL_SQL_OK`, `0` `PUBLIC` leaks).
  - Active benchmarked database `fitnesslife_bench_s3` contains full seeded dataset, partitioned `CHECK_IN`, `CHECK_IN_ACTIVE`, materialized views, `sp_checkin`, `sp_checkout`, and least-privilege roles (`fitnesslife_app`, `fitnesslife_auth`, `fitnesslife_hq`, `fitnesslife_migrator`).

## 3. Readiness Status Matrix

| Component | Status | Notes |
|---|---|---|
| `database/install.sql` | **Completed** | Verified clean install on isolated DB (`INSTALL_SQL_OK`). |
| `database/step5_optimization/*` | **Completed** | Indexes, `CHECK_IN` partitioning, MVs, and partition maintenance active. |
| `database/step6_benchmark/*` | **Completed** | S0–S3 benchmark evidence and concurrency verification complete. |
| `database/step7_branch_checkin.sql` | **Completed** | `CHI_NHANH.SucChua`, `CHECK_IN_ACTIVE`, `sp_checkin`, `sp_checkout` active. |
| `database/step7_security_hardening.sql` | **Completed** | `fitnesslife_app` / `fitnesslife_migrator` least-privilege grants, zero `PUBLIC` leaks. |
| `database/schema_final.sql` removal | **Completed** | File deleted; docs updated with `pg_dump --schema-only` guidance. |
| Runtime non-superuser DB login | **Completed** | `fitnesslife_app` NOLOGIN role ready; app connects via configured credentials (`PGUSER`). |
| Auth `POST /api/v1/auth/login` | **Blocked (External)** | Owned by Auth module (`501 NOT_IMPLEMENTED` scaffold); JWT issuance works via `authService.issueToken`. |

