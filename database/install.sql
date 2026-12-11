-- ============================================================================
-- FitnessLife8386 — Unified Canonical Database Installation Script
-- File: database/install.sql
-- Usage: psql -v ON_ERROR_STOP=1 -U <admin_user> -d <target_db> -f database/install.sql
-- Order: Preserves exact 17-step installation & upgrade sequence.
-- ============================================================================

\set ON_ERROR_STOP on

\echo '==> [1/17] Base DDL (schema/01_base_tables.sql)...'
\ir schema/01_base_tables.sql

\echo '==> [2/17] Core Invoice, Loyalty & Activation Triggers (business/01_invoice_loyalty_activation.sql)...'
\ir business/01_invoice_loyalty_activation.sql

\echo '==> [3/17] PT Booking, Overbooking & Commission (business/02_pt_booking_commission.sql)...'
\ir business/02_pt_booking_commission.sql

\echo '==> [4/17] Performance Indexes S1 (optimization/02_create_indexes.sql)...'
\ir optimization/02_create_indexes.sql

\echo '==> [5/17] Monthly CHECK_IN Partitioning S2 (optimization/03_partition_check_in.sql)...'
\ir optimization/03_partition_check_in.sql

\echo '==> [6/17] Reporting Materialized Views S3 (optimization/05_reporting_views.sql)...'
\ir optimization/05_reporting_views.sql

\echo '==> [7/17] Partition Maintenance Safeguards (optimization/07_partition_maintenance.sql)...'
\ir optimization/07_partition_maintenance.sql

\echo '==> [8/17] Official Check-in/Check-out & Branch Capacity (business/03_branch_checkin_capacity.sql)...'
\ir business/03_branch_checkin_capacity.sql

\echo '==> [9/17] Atomic Inventory & Stock Transfer Procedures (business/04_inventory_transfer_procedures.sql)...'
\ir business/04_inventory_transfer_procedures.sql

\echo '==> [10/17] Least-Privilege Security Hardening (security/01_least_privilege_roles.sql)...'
\ir security/01_least_privilege_roles.sql

\echo '==> [11/17] Authentication Schema & Roles (schema/02_auth_tables_and_procedures.sql)...'
\ir schema/02_auth_tables_and_procedures.sql

\echo '==> [12/17] UI-Database Alignment & HQ Role (schema/03_branch_service_and_hq_role.sql)...'
\ir schema/03_branch_service_and_hq_role.sql

\echo '==> [13/17] Final Business Rules DEC-09, DEC-10 & F-03 (business/05_inventory_threshold_and_pt_rules.sql)...'
\ir business/05_inventory_threshold_and_pt_rules.sql

\echo '==> [14/17] Confirmed Membership Ranking Policy (business/06_membership_ranking_policy.sql)...'
\ir business/06_membership_ranking_policy.sql

\echo '==> [15/17] HQ Safe-Delete & Reporting MV Refresh Procedures (business/07_hq_catalog_and_mv_procedures.sql)...'
\ir business/07_hq_catalog_and_mv_procedures.sql

\echo '==> [16/17] Persistent Online Checkout Idempotency (security/02_checkout_idempotency.sql)...'
\ir security/02_checkout_idempotency.sql

\echo '==> [17/17] Single-Use Dynamic QR Pass Anti-Replay (security/03_qr_pass_anti_replay.sql)...'
\ir security/03_qr_pass_anti_replay.sql

\echo '==> FitnessLife8386 database installation completed successfully.'
