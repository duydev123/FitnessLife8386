-- ============================================================================
-- STEP 5.1: EXISTING INDEX INVENTORY
-- Kiểm tra toàn bộ index hiện có trên schema public (PK, UNIQUE, user-created)
-- ============================================================================

SELECT
    schemaname,
    tablename,
    indexname,
    pg_size_pretty(pg_relation_size(indexrelid)) AS index_size,
    indexdef
FROM pg_indexes
JOIN pg_stat_user_indexes ON indexname = indexrelname AND tablename = relname
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

