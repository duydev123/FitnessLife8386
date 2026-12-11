-- ============================================================================
-- FitnessLife8386 — Unified Canonical Database Installation Script
-- File: database/install.sql
-- Usage: psql -v ON_ERROR_STOP=1 -U <admin_user> -d <target_db> -f database/install.sql
-- Order: Matches docs/audit/DATABASE_INSTALLATION_ORDER.md (Phase 3)
-- ============================================================================

\set ON_ERROR_STOP on

\echo '==> [1/15] Base DDL (database/table.sql)...'
\ir table.sql

\echo '==> [2/15] Core Invoice, Loyalty & Activation Triggers (step3_hoadon_hang.sql)...'
\ir step3_hoadon_hang.sql

\echo '==> [3/15] PT Booking, Overbooking & Commission (step3_vd02_vd05.sql)...'
\ir step3_vd02_vd05.sql

\echo '==> [4/15] Performance Indexes S1 (step5_optimization/02_create_indexes.sql)...'
\ir step5_optimization/02_create_indexes.sql

\echo '==> [5/15] Monthly CHECK_IN Partitioning S2 (step5_optimization/03_partition_check_in.sql)...'
\ir step5_optimization/03_partition_check_in.sql

\echo '==> [6/15] Reporting Materialized Views S3 (step5_optimization/05_reporting_views.sql)...'
\ir step5_optimization/05_reporting_views.sql

\echo '==> [7/15] Partition Maintenance Safeguards (step5_optimization/07_partition_maintenance.sql)...'
\ir step5_optimization/07_partition_maintenance.sql

\echo '==> [8/15] Official Check-in/Check-out & Branch Capacity (step7_branch_checkin.sql)...'
\ir step7_branch_checkin.sql

\echo '==> [9/15] Atomic Inventory & Stock Transfer Procedures (step7_inventory_procedures.sql)...'
\ir step7_inventory_procedures.sql

\echo '==> [10/15] Least-Privilege Security Hardening (step7_security_hardening.sql)...'
\ir step7_security_hardening.sql

\echo '==> [11/15] Authentication Schema & Roles (step8_auth_schema.sql)...'
\ir step8_auth_schema.sql

\echo '==> [12/15] UI-Database Alignment & HQ Role (step9_ui_database_alignment.sql)...'
\ir step9_ui_database_alignment.sql

\echo '==> [13/15] Final Business Rules DEC-09, DEC-10 & F-03 (step10_final_business_rules.sql)...'
\ir step10_final_business_rules.sql

\echo '==> [14/15] Confirmed Membership Ranking Policy (step11_membership_ranking_policy.sql)...'
\ir step11_membership_ranking_policy.sql

\echo '==> [15/15] HQ Safe-Delete & Reporting MV Refresh Procedures (step12_hq_procedures.sql)...'
\ir step12_hq_procedures.sql

\echo '==> FitnessLife8386 database installation completed successfully.'
