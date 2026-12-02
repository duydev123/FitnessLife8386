-- ============================================================================
-- STEP 5.6: REFRESH MATERIALIZED VIEWS (CONCURRENTLY)
-- ============================================================================

\timing on
REFRESH MATERIALIZED VIEW CONCURRENTLY mv_thong_ke_checkin_thang;
REFRESH MATERIALIZED VIEW CONCURRENTLY mv_doanh_thu_thang_chinhanh;
\timing off
