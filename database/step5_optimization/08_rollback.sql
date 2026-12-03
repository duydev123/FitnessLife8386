-- ============================================================================
-- STEP 5.8: ROLLBACK SCRIPT (HẠ TẦNG TỐI ƯU CỦA HOÀNG)
-- ============================================================================

DROP MATERIALIZED VIEW IF EXISTS mv_doanh_thu_thang_chinhanh CASCADE;
DROP MATERIALIZED VIEW IF EXISTS mv_thong_ke_checkin_thang CASCADE;

DROP TRIGGER IF EXISTS trg_checkin_truncate_global_id ON CHECK_IN;
DROP TRIGGER IF EXISTS trg_checkin_global_id ON CHECK_IN;
DROP FUNCTION IF EXISTS fn_truncate_checkin_global_id();
DROP FUNCTION IF EXISTS fn_sync_checkin_global_id();
DROP TABLE IF EXISTS CHECK_IN_GLOBAL_ID;

DROP FUNCTION IF EXISTS fn_hoang_tao_partition_checkin_thang(DATE);
DROP FUNCTION IF EXISTS fn_hoang_detach_partition_checkin(DATE);
DROP FUNCTION IF EXISTS fn_hoang_drop_partition_checkin(DATE);
DROP FUNCTION IF EXISTS fn_hoang_reconcile_checkin_global_id();

DROP INDEX IF EXISTS idx_dkg_hoivien_active;
DROP INDEX IF EXISTS idx_ci_hoivien_thoigian;
DROP INDEX IF EXISTS idx_ci_thoigian_chinhanh;
DROP INDEX IF EXISTS idx_hd_paid_ngaylap_cn;
DROP INDEX IF EXISTS idx_hd_hoivien_paid;
