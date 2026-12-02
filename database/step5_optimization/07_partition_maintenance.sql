-- ============================================================================
-- STEP 5.7: PARTITION MAINTENANCE & GLOBAL ID SAFETY
-- Đảm bảo CHECK_IN_GLOBAL_ID luôn đồng bộ khi tạo mới, TRUNCATE, DETACH hoặc DROP partition.
-- ============================================================================

-- 1. Tạo partition tháng mới
CREATE OR REPLACE FUNCTION fn_hoang_tao_partition_checkin_thang(p_thang DATE)
RETURNS TEXT AS $$
DECLARE
    v_start DATE := date_trunc('month', p_thang)::date;
    v_end   DATE := (v_start + INTERVAL '1 month')::date;
    v_name  TEXT := 'check_in_' || to_char(v_start, 'YYYY_MM');
BEGIN
    IF to_regclass(v_name) IS NOT NULL THEN
        RETURN 'Partition ' || v_name || ' already exists';
    END IF;

    EXECUTE format(
        'CREATE TABLE %I PARTITION OF CHECK_IN FOR VALUES FROM (%L) TO (%L)',
        v_name, v_start::text, v_end::text
    );
    RETURN 'Created partition ' || v_name || ' [' || v_start || ', ' || v_end || ')';
END;
$$ LANGUAGE plpgsql;

-- 2. Trigger đồng bộ CHECK_IN_GLOBAL_ID khi TRUNCATE CHECK_IN hoặc TRUNCATE partition con
CREATE OR REPLACE FUNCTION fn_truncate_checkin_global_id()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_TABLE_NAME = 'check_in' THEN
        TRUNCATE TABLE CHECK_IN_GLOBAL_ID;
    ELSE
        DELETE FROM CHECK_IN_GLOBAL_ID g
        WHERE NOT EXISTS (
            SELECT 1 FROM CHECK_IN c WHERE c.MaCheckIn = g.MaCheckIn
        );
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_checkin_truncate_global_id ON CHECK_IN;
CREATE TRIGGER trg_checkin_truncate_global_id
AFTER TRUNCATE ON CHECK_IN
FOR EACH STATEMENT
EXECUTE FUNCTION fn_truncate_checkin_global_id();

-- 3. Gỡ (DETACH) partition tháng một cách an toàn & đồng bộ CHECK_IN_GLOBAL_ID
CREATE OR REPLACE FUNCTION fn_hoang_detach_partition_checkin(p_thang DATE)
RETURNS TEXT AS $$
DECLARE
    v_start   DATE := date_trunc('month', p_thang)::date;
    v_end     DATE := (v_start + INTERVAL '1 month')::date;
    v_name    TEXT := 'check_in_' || to_char(v_start, 'YYYY_MM');
    v_deleted BIGINT;
BEGIN
    IF to_regclass(v_name) IS NULL THEN
        RETURN 'Partition ' || v_name || ' does not exist';
    END IF;

    DELETE FROM CHECK_IN_GLOBAL_ID
    WHERE ThoiGianVao >= v_start::timestamp
      AND ThoiGianVao <  v_end::timestamp;
    GET DIAGNOSTICS v_deleted = ROW_COUNT;

    EXECUTE format('ALTER TABLE CHECK_IN DETACH PARTITION %I', v_name);
    RETURN format('Detached %s and removed %s global IDs', v_name, v_deleted);
END;
$$ LANGUAGE plpgsql;

-- 4. Xóa (DROP) partition tháng một cách an toàn & đồng bộ CHECK_IN_GLOBAL_ID
CREATE OR REPLACE FUNCTION fn_hoang_drop_partition_checkin(p_thang DATE)
RETURNS TEXT AS $$
DECLARE
    v_start   DATE := date_trunc('month', p_thang)::date;
    v_end     DATE := (v_start + INTERVAL '1 month')::date;
    v_name    TEXT := 'check_in_' || to_char(v_start, 'YYYY_MM');
    v_deleted BIGINT;
BEGIN
    IF to_regclass(v_name) IS NULL THEN
        RETURN 'Partition ' || v_name || ' does not exist';
    END IF;

    DELETE FROM CHECK_IN_GLOBAL_ID
    WHERE ThoiGianVao >= v_start::timestamp
      AND ThoiGianVao <  v_end::timestamp;
    GET DIAGNOSTICS v_deleted = ROW_COUNT;

    EXECUTE format('DROP TABLE %I', v_name);
    RETURN format('Dropped %s and removed %s global IDs', v_name, v_deleted);
END;
$$ LANGUAGE plpgsql;

-- 5. Đối soát & sửa lệch (nếu có thao tác DDL thủ công ngoài hàm chuẩn)
CREATE OR REPLACE FUNCTION fn_hoang_reconcile_checkin_global_id()
RETURNS TABLE (removed_orphans BIGINT, added_missing BIGINT) AS $$
DECLARE
    v_rem BIGINT := 0;
    v_add BIGINT := 0;
BEGIN
    DELETE FROM CHECK_IN_GLOBAL_ID g
    WHERE NOT EXISTS (SELECT 1 FROM CHECK_IN c WHERE c.MaCheckIn = g.MaCheckIn);
    GET DIAGNOSTICS v_rem = ROW_COUNT;

    INSERT INTO CHECK_IN_GLOBAL_ID (MaCheckIn, ThoiGianVao)
    SELECT c.MaCheckIn, c.ThoiGianVao
    FROM CHECK_IN c
    WHERE NOT EXISTS (SELECT 1 FROM CHECK_IN_GLOBAL_ID g WHERE g.MaCheckIn = c.MaCheckIn)
    ON CONFLICT (MaCheckIn) DO NOTHING;
    GET DIAGNOSTICS v_add = ROW_COUNT;

    RETURN QUERY SELECT v_rem, v_add;
END;
$$ LANGUAGE plpgsql;
