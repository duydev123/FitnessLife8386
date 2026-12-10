-- ============================================================================
-- FitnessLife8386 — Unified Canonical Database Installation Script
-- File: database/install.sql
-- Usage: psql -v ON_ERROR_STOP=1 -U <admin_user> -d <target_db> -f database/install.sql
-- Order: Matches docs/audit/DATABASE_INSTALLATION_ORDER.md (Phase 2.6)
-- ============================================================================

\set ON_ERROR_STOP on

\echo '==> [1/13] Base DDL (database/table.sql)...'
\ir table.sql

\echo '==> [2/13] Core Invoice, Loyalty & Activation Triggers (step3_hoadon_hang.sql)...'
\ir step3_hoadon_hang.sql

\echo '==> [3/13] PT Booking, Overbooking & Commission (step3_vd02_vd05.sql)...'
\ir step3_vd02_vd05.sql

\echo '==> [4/13] Performance Indexes S1 (step5_optimization/02_create_indexes.sql)...'
\ir step5_optimization/02_create_indexes.sql

\echo '==> [5/13] Monthly CHECK_IN Partitioning S2 (step5_optimization/03_partition_check_in.sql)...'
\ir step5_optimization/03_partition_check_in.sql

\echo '==> [6/13] Reporting Materialized Views S3 (step5_optimization/05_reporting_views.sql)...'
\ir step5_optimization/05_reporting_views.sql

\echo '==> [7/13] Partition Maintenance Safeguards (step5_optimization/07_partition_maintenance.sql)...'
\ir step5_optimization/07_partition_maintenance.sql

\echo '==> [8/13] Official Check-in/Check-out & Branch Capacity (step7_branch_checkin.sql)...'
\ir step7_branch_checkin.sql

\echo '==> [9/13] Atomic Inventory & Stock Transfer Procedures (step7_inventory_procedures.sql)...'
\ir step7_inventory_procedures.sql

\echo '==> [10/13] Least-Privilege Security Hardening (step7_security_hardening.sql)...'
\ir step7_security_hardening.sql

\echo '==> [11/13] Authentication Schema & Roles (step8_auth_schema.sql)...'
\ir step8_auth_schema.sql

\echo '==> [12/13] UI-Database Alignment & HQ Role (step9_ui_database_alignment.sql)...'
\ir step9_ui_database_alignment.sql

\echo '==> [13/14] Final Business Rules DEC-09, DEC-10 & F-03 (step10_final_business_rules.sql)...'
\ir step10_final_business_rules.sql

\echo '==> [14/14] Confirmed Membership Ranking Policy (step11_membership_ranking_policy.sql)...'
\ir step11_membership_ranking_policy.sql

\echo '==> FitnessLife8386 database installation completed successfully.'

