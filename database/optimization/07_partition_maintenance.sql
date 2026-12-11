-- ============================================================================
-- STEP 5.7: PARTITION MAINTENANCE & GLOBAL ID SAFETY (HARDENED — PART-01)
-- Đảm bảo CHECK_IN_GLOBAL_ID & CHECK_IN_ACTIVE luôn đồng bộ khi tạo, TRUNCATE, DETACH hoặc DROP partition.
-- ============================================================================

-- 1. Tạo partition tháng mới
CREATE OR REPLACE FUNCTION fn_hoang_tao_partition_checkin_thang(p_thang DATE)
RETURNS TEXT AS $$
DECLARE
    v_start DATE := date_trunc('month', p_thang)::date;
    v_end   DATE := (v_start + INTERVAL '1 month')::date;
    v_name  TEXT := 'check_in_' || to_char(v_start, 'YYYY_MM');
BEGIN
    IF to_regclass('public.' || v_name) IS NOT NULL THEN
        RETURN 'Partition ' || v_name || ' already exists';
    END IF;

    EXECUTE format(
        'CREATE TABLE public.%I PARTITION OF public.CHECK_IN FOR VALUES FROM (%L) TO (%L)',
        v_name, v_start::text, v_end::text
    );
    RETURN 'Created partition ' || v_name || ' [' || v_start || ', ' || v_end || ')';
END;
$$ LANGUAGE plpgsql
SET search_path = public, pg_temp;

-- 2. Trigger đồng bộ CHECK_IN_GLOBAL_ID khi TRUNCATE CHECK_IN hoặc TRUNCATE partition con
CREATE OR REPLACE FUNCTION fn_truncate_checkin_global_id()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_TABLE_NAME = 'check_in' THEN
        TRUNCATE TABLE public.CHECK_IN_GLOBAL_ID;
    ELSE
        DELETE FROM public.CHECK_IN_GLOBAL_ID g
        WHERE NOT EXISTS (
            SELECT 1 FROM public.CHECK_IN c WHERE c.MaCheckIn = g.MaCheckIn
        );
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql
SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS trg_checkin_truncate_global_id ON CHECK_IN;
CREATE TRIGGER trg_checkin_truncate_global_id
AFTER TRUNCATE ON CHECK_IN
FOR EACH STATEMENT
EXECUTE FUNCTION fn_truncate_checkin_global_id();

-- 3. Gỡ (DETACH) partition tháng một cách an toàn (giữ bảng rời phục vụ lưu trữ)
CREATE OR REPLACE FUNCTION fn_hoang_detach_partition_checkin(p_thang DATE)
RETURNS TEXT AS $$
DECLARE
    v_start      DATE := date_trunc('month', p_thang)::date;
    v_end        DATE := (v_start + INTERVAL '1 month')::date;
    v_name       TEXT := 'check_in_' || to_char(v_start, 'YYYY_MM');
    v_open_cnt   BIGINT := 0;
    v_active_cnt BIGINT := 0;
    v_deleted    BIGINT := 0;
BEGIN
    IF to_regclass('public.' || v_name) IS NULL THEN
        RETURN 'Partition ' || v_name || ' does not exist';
    END IF;

    -- Lock target partition to prevent concurrent check-ins entering during validation
    EXECUTE format('LOCK TABLE public.%I IN ACCESS EXCLUSIVE MODE', v_name);

    EXECUTE format('SELECT COUNT(*) FROM public.%I WHERE ThoiGianRa IS NULL', v_name)
    INTO v_open_cnt;

    IF to_regclass('public.check_in_active') IS NOT NULL THEN
        SELECT COUNT(*) INTO v_active_cnt
        FROM public.CHECK_IN_ACTIVE
        WHERE ThoiGianVao >= v_start::timestamp
          AND ThoiGianVao <  v_end::timestamp;
    END IF;

    IF v_open_cnt > 0 OR v_active_cnt > 0 THEN
        RAISE EXCEPTION 'Cannot DETACH partition %: % open session(s) in partition, % active registry row(s) exist',
            v_name, v_open_cnt, v_active_cnt;
    END IF;

    DELETE FROM public.CHECK_IN_GLOBAL_ID
    WHERE ThoiGianVao >= v_start::timestamp
      AND ThoiGianVao <  v_end::timestamp;
    GET DIAGNOSTICS v_deleted = ROW_COUNT;

    EXECUTE format('ALTER TABLE public.CHECK_IN DETACH PARTITION public.%I', v_name);
    RETURN format('Detached %s (retained for archive) and removed %s global IDs', v_name, v_deleted);
END;
$$ LANGUAGE plpgsql
SET search_path = public, pg_temp;

-- 4. Xóa (DROP) partition tháng một cách an toàn (chỉ cho phép khi không còn phiên mở)
CREATE OR REPLACE FUNCTION fn_hoang_drop_partition_checkin(p_thang DATE)
RETURNS TEXT AS $$
DECLARE
    v_start      DATE := date_trunc('month', p_thang)::date;
    v_end        DATE := (v_start + INTERVAL '1 month')::date;
    v_name       TEXT := 'check_in_' || to_char(v_start, 'YYYY_MM');
    v_open_cnt   BIGINT := 0;
    v_active_cnt BIGINT := 0;
    v_deleted    BIGINT := 0;
BEGIN
    IF to_regclass('public.' || v_name) IS NULL THEN
        RETURN 'Partition ' || v_name || ' does not exist';
    END IF;

    -- Lock target partition to prevent concurrent check-ins entering during validation
    EXECUTE format('LOCK TABLE public.%I IN ACCESS EXCLUSIVE MODE', v_name);

    EXECUTE format('SELECT COUNT(*) FROM public.%I WHERE ThoiGianRa IS NULL', v_name)
    INTO v_open_cnt;

    IF to_regclass('public.check_in_active') IS NOT NULL THEN
        SELECT COUNT(*) INTO v_active_cnt
        FROM public.CHECK_IN_ACTIVE
        WHERE ThoiGianVao >= v_start::timestamp
          AND ThoiGianVao <  v_end::timestamp;
    END IF;

    IF v_open_cnt > 0 OR v_active_cnt > 0 THEN
        RAISE EXCEPTION 'Cannot DROP partition %: % open session(s) in partition, % active registry row(s) exist',
            v_name, v_open_cnt, v_active_cnt;
    END IF;

    DELETE FROM public.CHECK_IN_GLOBAL_ID
    WHERE ThoiGianVao >= v_start::timestamp
      AND ThoiGianVao <  v_end::timestamp;
    GET DIAGNOSTICS v_deleted = ROW_COUNT;

    EXECUTE format('DROP TABLE public.%I', v_name);
    RETURN format('Dropped %s and removed %s global IDs', v_name, v_deleted);
END;
$$ LANGUAGE plpgsql
SET search_path = public, pg_temp;

-- 5. Đối soát & sửa lệch (nếu có thao tác DDL thủ công ngoài hàm chuẩn)
CREATE OR REPLACE FUNCTION fn_hoang_reconcile_checkin_global_id()
RETURNS TABLE (removed_orphans BIGINT, added_missing BIGINT) AS $$
DECLARE
    v_rem BIGINT := 0;
    v_add BIGINT := 0;
BEGIN
    DELETE FROM public.CHECK_IN_GLOBAL_ID g
    WHERE NOT EXISTS (SELECT 1 FROM public.CHECK_IN c WHERE c.MaCheckIn = g.MaCheckIn);
    GET DIAGNOSTICS v_rem = ROW_COUNT;

    INSERT INTO public.CHECK_IN_GLOBAL_ID (MaCheckIn, ThoiGianVao)
    SELECT c.MaCheckIn, c.ThoiGianVao
    FROM public.CHECK_IN c
    WHERE NOT EXISTS (SELECT 1 FROM public.CHECK_IN_GLOBAL_ID g WHERE g.MaCheckIn = c.MaCheckIn)
    ON CONFLICT (MaCheckIn) DO NOTHING;
    GET DIAGNOSTICS v_add = ROW_COUNT;

    RETURN QUERY SELECT v_rem, v_add;
END;
$$ LANGUAGE plpgsql
SET search_path = public, pg_temp;

-- Restrict maintenance functions from PUBLIC (owner / migrator only)
REVOKE ALL ON FUNCTION
    fn_hoang_tao_partition_checkin_thang(DATE),
    fn_hoang_detach_partition_checkin(DATE),
    fn_hoang_drop_partition_checkin(DATE),
    fn_hoang_reconcile_checkin_global_id()
FROM PUBLIC;
