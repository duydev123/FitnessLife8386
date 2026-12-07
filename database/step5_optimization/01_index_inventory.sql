-- ============================================================================
-- STEP 5.1: EXISTING INDEX INVENTORY
-- Kiểm tra toàn bộ index hiện có trên schema public (PK, UNIQUE, user-created)
-- ============================================================================

SELECT
    i.schemaname,
    i.tablename,
    i.indexname,
    pg_size_pretty(pg_relation_size(s.indexrelid)) AS index_size,
    i.indexdef
FROM pg_indexes i
JOIN pg_stat_user_indexes s
  ON s.schemaname = i.schemaname
 AND s.relname = i.tablename
 AND s.indexrelname = i.indexname
WHERE i.schemaname = 'public'
ORDER BY i.tablename, i.indexname;

