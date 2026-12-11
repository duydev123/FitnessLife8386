-- ============================================================================
-- STEP 7A: BRANCH CAPACITY, CHECK_IN_ACTIVE REGISTRY & OFFICIAL CHECK-IN/OUT
-- File: database/step7_branch_checkin.sql
-- Decisions: DEC-01, DEC-02, DEC-03, DEC-04
-- ============================================================================

SET client_encoding = 'UTF8';

BEGIN;

-- 1. Branch capacity (DEC-03)
-- Note: DEFAULT 200 is a documented migration/demo backfill value, not a verified real-world capacity.
ALTER TABLE CHI_NHANH
    ADD COLUMN IF NOT EXISTS SucChua INTEGER NOT NULL DEFAULT 200
    CHECK (SucChua > 0);

-- 2. Database-level active check-in registry (DEC-02)
CREATE TABLE IF NOT EXISTS CHECK_IN_ACTIVE (
    MaHoiVien   VARCHAR(15) PRIMARY KEY
                REFERENCES HOI_VIEN(MaHoiVien) ON UPDATE CASCADE ON DELETE RESTRICT,
    MaCheckIn   VARCHAR(25) NOT NULL UNIQUE,
    MaChiNhanh  VARCHAR(10) NOT NULL
                REFERENCES CHI_NHANH(MaChiNhanh) ON UPDATE CASCADE ON DELETE RESTRICT,
    ThoiGianVao TIMESTAMP   NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_checkin_active_cn
    ON CHECK_IN_ACTIVE (MaChiNhanh);

-- 3. Safe backfill of existing open sessions (before enabling direct-edit protection)
DROP TRIGGER IF EXISTS trg_protect_checkin_active ON CHECK_IN_ACTIVE;

DO $$
DECLARE
    v_dup_members   INTEGER;
    v_stale_count   INTEGER;
    v_backfilled    INTEGER;
BEGIN
    SELECT COUNT(*) INTO v_dup_members
    FROM (
        SELECT MaHoiVien
        FROM CHECK_IN
        WHERE ThoiGianRa IS NULL
        GROUP BY MaHoiVien
        HAVING COUNT(*) > 1
    ) d;

    SELECT COUNT(*) INTO v_stale_count
    FROM CHECK_IN
    WHERE ThoiGianRa IS NULL
      AND ThoiGianVao < CURRENT_DATE - INTERVAL '1 day';

    IF v_dup_members > 0 OR v_stale_count > 0 THEN
        RAISE NOTICE 'CHECK_IN_ACTIVE backfill notice: % members have duplicate open sessions; % open sessions are older than 1 day (no rows deleted or checkout times fabricated).',
            v_dup_members, v_stale_count;
    END IF;

    INSERT INTO CHECK_IN_ACTIVE (MaHoiVien, MaCheckIn, MaChiNhanh, ThoiGianVao)
    SELECT DISTINCT ON (MaHoiVien) MaHoiVien, MaCheckIn, MaChiNhanh, ThoiGianVao
    FROM CHECK_IN
    WHERE ThoiGianRa IS NULL
    ORDER BY MaHoiVien, ThoiGianVao DESC, MaCheckIn DESC
    ON CONFLICT (MaHoiVien) DO NOTHING;

    GET DIAGNOSTICS v_backfilled = ROW_COUNT;
    RAISE NOTICE 'CHECK_IN_ACTIVE backfill complete: % active sessions registered.', v_backfilled;
END $$;

-- 4. Guard direct tampering on CHECK_IN_ACTIVE outside CHECK_IN sync triggers
CREATE OR REPLACE FUNCTION fn_protect_checkin_active()
RETURNS TRIGGER AS $$
BEGIN
    IF pg_trigger_depth() < 2 THEN
        RAISE EXCEPTION 'CHECK_IN_ACTIVE is managed atomically via CHECK_IN and sp_checkin/sp_checkout';
    END IF;
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_protect_checkin_active
BEFORE INSERT OR UPDATE OR DELETE ON CHECK_IN_ACTIVE
FOR EACH ROW EXECUTE FUNCTION fn_protect_checkin_active();

-- 5. Atomic synchronization triggers between CHECK_IN (partitioned or unpartitioned) & CHECK_IN_ACTIVE
CREATE OR REPLACE FUNCTION fn_sync_checkin_active_row()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.ThoiGianRa IS NULL THEN
            INSERT INTO CHECK_IN_ACTIVE (MaHoiVien, MaCheckIn, MaChiNhanh, ThoiGianVao)
            VALUES (NEW.MaHoiVien, NEW.MaCheckIn, NEW.MaChiNhanh, NEW.ThoiGianVao);
        END IF;
        RETURN NULL;
    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.ThoiGianRa IS NULL AND NEW.ThoiGianRa IS NOT NULL THEN
            DELETE FROM CHECK_IN_ACTIVE WHERE MaCheckIn = OLD.MaCheckIn;
        ELSIF OLD.ThoiGianRa IS NOT NULL AND NEW.ThoiGianRa IS NULL THEN
            INSERT INTO CHECK_IN_ACTIVE (MaHoiVien, MaCheckIn, MaChiNhanh, ThoiGianVao)
            VALUES (NEW.MaHoiVien, NEW.MaCheckIn, NEW.MaChiNhanh, NEW.ThoiGianVao);
        ELSIF OLD.ThoiGianRa IS NULL AND NEW.ThoiGianRa IS NULL THEN
            IF OLD.MaHoiVien IS DISTINCT FROM NEW.MaHoiVien
               OR OLD.MaCheckIn IS DISTINCT FROM NEW.MaCheckIn
               OR OLD.MaChiNhanh IS DISTINCT FROM NEW.MaChiNhanh
               OR OLD.ThoiGianVao IS DISTINCT FROM NEW.ThoiGianVao THEN
                DELETE FROM CHECK_IN_ACTIVE WHERE MaCheckIn = OLD.MaCheckIn;
                INSERT INTO CHECK_IN_ACTIVE (MaHoiVien, MaCheckIn, MaChiNhanh, ThoiGianVao)
                VALUES (NEW.MaHoiVien, NEW.MaCheckIn, NEW.MaChiNhanh, NEW.ThoiGianVao);
            END IF;
        END IF;
        RETURN NULL;
    ELSIF TG_OP = 'DELETE' THEN
        IF OLD.ThoiGianRa IS NULL THEN
            DELETE FROM CHECK_IN_ACTIVE WHERE MaCheckIn = OLD.MaCheckIn;
        END IF;
        RETURN NULL;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_checkin_active_row ON CHECK_IN;
CREATE TRIGGER trg_sync_checkin_active_row
AFTER INSERT OR UPDATE OR DELETE ON CHECK_IN
FOR EACH ROW EXECUTE FUNCTION fn_sync_checkin_active_row();

CREATE OR REPLACE FUNCTION fn_sync_checkin_active_truncate()
RETURNS TRIGGER AS $$
BEGIN
    TRUNCATE TABLE CHECK_IN_ACTIVE;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_checkin_active_truncate ON CHECK_IN;
CREATE TRIGGER trg_sync_checkin_active_truncate
AFTER TRUNCATE ON CHECK_IN
FOR EACH STATEMENT EXECUTE FUNCTION fn_sync_checkin_active_truncate();

-- 6. Official Check-in & Check-out Procedures (DEC-01, DEC-04)
CREATE SEQUENCE IF NOT EXISTS seq_official_checkin_id START WITH 1000000 INCREMENT BY 1;

CREATE OR REPLACE PROCEDURE sp_checkin(
    IN  p_MaHoiVien    VARCHAR(15),
    IN  p_MaChiNhanh   VARCHAR(10),
    IN  p_CuaKiemSoat  VARCHAR(50),
    IN  p_ThietBi      VARCHAR(50),
    IN  p_ThoiGian     TIMESTAMP,
    OUT p_Success      BOOLEAN,
    OUT p_MaCheckIn    VARCHAR(25),
    OUT p_Code         VARCHAR(40),
    OUT p_Message      TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_ts           TIMESTAMP := COALESCE(p_ThoiGian, CURRENT_TIMESTAMP);
    v_cua          VARCHAR(50) := COALESCE(NULLIF(TRIM(p_CuaKiemSoat), ''), 'Cổng chính');
    v_tb           VARCHAR(50) := COALESCE(NULLIF(TRIM(p_ThietBi), ''), 'Kiosk-01');
    v_hv_exists    BOOLEAN;
    v_cn_status    VARCHAR(30);
    v_gio_mo       TIME;
    v_gio_dong     TIME;
    v_suc_chua     INTEGER;
    v_has_access   BOOLEAN;
    v_already_in   BOOLEAN;
    v_current_occ  INTEGER;
    v_ma_ci        VARCHAR(25);
BEGIN
    p_Success := FALSE;
    p_MaCheckIn := NULL;

    -- Serialize concurrent check-ins for the same member and for branch capacity
    PERFORM pg_advisory_xact_lock(hashtext('CHECKIN_HV:' || p_MaHoiVien)::bigint);
    PERFORM pg_advisory_xact_lock(hashtext('CHECKIN_CN:' || p_MaChiNhanh)::bigint);

    -- 1. Member existence
    SELECT EXISTS(SELECT 1 FROM HOI_VIEN WHERE MaHoiVien = p_MaHoiVien)
    INTO v_hv_exists;
    IF NOT v_hv_exists THEN
        p_Code := 'MEMBER_NOT_FOUND';
        p_Message := format('Hội viên %s không tồn tại', p_MaHoiVien);
        RETURN;
    END IF;

    -- 2. Active branch & opening hours
    SELECT TrangThai, GioMoCua, GioDongCua, SucChua
    INTO v_cn_status, v_gio_mo, v_gio_dong, v_suc_chua
    FROM CHI_NHANH
    WHERE MaChiNhanh = p_MaChiNhanh;

    IF NOT FOUND THEN
        p_Code := 'BRANCH_NOT_FOUND';
        p_Message := format('Chi nhánh %s không tồn tại', p_MaChiNhanh);
        RETURN;
    END IF;

    IF v_cn_status <> 'Đang hoạt động' THEN
        p_Code := 'BRANCH_INACTIVE';
        p_Message := format('Chi nhánh %s hiện ở trạng thái %s', p_MaChiNhanh, v_cn_status);
        RETURN;
    END IF;

    IF v_ts::time < v_gio_mo OR v_ts::time > v_gio_dong THEN
        p_Code := 'OUTSIDE_OPENING_HOURS';
        p_Message := format('Ngoài giờ hoạt động (%s - %s) của chi nhánh %s', v_gio_mo, v_gio_dong, p_MaChiNhanh);
        RETURN;
    END IF;

    -- 3. Eligible gym-access membership (all-access across active branches, excluding Spa-only passes)
    SELECT EXISTS(
        SELECT 1
        FROM DANG_KY_GOI d
        JOIN GOI_DICH_VU g ON g.MaGoi = d.MaGoi
        WHERE d.MaHoiVien = p_MaHoiVien
          AND d.TrangThai = 'Đang hiệu lực'
          AND v_ts::date BETWEEN d.NgayBatDau AND d.NgayKetThuc
          AND g.PhanLoaiDichVu IN ('Gym', 'Yoga', 'PT 1-1')
    ) INTO v_has_access;

    IF NOT v_has_access THEN
        p_Code := 'NO_ELIGIBLE_MEMBERSHIP';
        p_Message := format('Hội viên %s không có gói tập Gym/Yoga/PT đang hiệu lực', p_MaHoiVien);
        RETURN;
    END IF;

    -- 4. Duplicate open-session check
    SELECT EXISTS(
        SELECT 1 FROM CHECK_IN_ACTIVE WHERE MaHoiVien = p_MaHoiVien
    ) INTO v_already_in;

    IF v_already_in THEN
        p_Code := 'ALREADY_CHECKED_IN';
        p_Message := format('Hội viên %s đang có phiên check-in chưa check-out', p_MaHoiVien);
        RETURN;
    END IF;

    -- 5. Branch capacity check
    SELECT COUNT(*) INTO v_current_occ
    FROM CHECK_IN_ACTIVE
    WHERE MaChiNhanh = p_MaChiNhanh;

    IF v_current_occ >= v_suc_chua THEN
        p_Code := 'BRANCH_FULL';
        p_Message := format('Chi nhánh %s đã đạt sức chứa tối đa (%s/%s)', p_MaChiNhanh, v_current_occ, v_suc_chua);
        RETURN;
    END IF;

    -- 6. Insert into CHECK_IN (sync trigger atomically updates CHECK_IN_ACTIVE)
    v_ma_ci := 'CI_' || nextval('seq_official_checkin_id');
    INSERT INTO CHECK_IN (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, ThoiGianRa, CuaKiemSoat, ThietBi)
    VALUES (v_ma_ci, p_MaHoiVien, p_MaChiNhanh, v_ts, NULL, v_cua, v_tb);

    p_Success := TRUE;
    p_MaCheckIn := v_ma_ci;
    p_Code := 'CHECKIN_OK';
    p_Message := 'Check-in thành công';
END;
$$;


CREATE OR REPLACE PROCEDURE sp_checkout(
    IN  p_MaHoiVien    VARCHAR(15),
    IN  p_ThoiGianRa   TIMESTAMP,
    OUT p_Success      BOOLEAN,
    OUT p_MaCheckIn    VARCHAR(25),
    OUT p_Code         VARCHAR(40),
    OUT p_Message      TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_ts_out        TIMESTAMP := COALESCE(p_ThoiGianRa, CURRENT_TIMESTAMP);
    v_ma_ci         VARCHAR(25);
    v_thoi_gian_vao TIMESTAMP;
BEGIN
    p_Success := FALSE;
    p_MaCheckIn := NULL;

    PERFORM pg_advisory_xact_lock(hashtext('CHECKIN_HV:' || p_MaHoiVien)::bigint);

    SELECT MaCheckIn, ThoiGianVao
    INTO v_ma_ci, v_thoi_gian_vao
    FROM CHECK_IN_ACTIVE
    WHERE MaHoiVien = p_MaHoiVien
    FOR UPDATE;

    IF NOT FOUND THEN
        p_Code := 'NO_ACTIVE_SESSION';
        p_Message := format('Hội viên %s không có phiên check-in đang mở', p_MaHoiVien);
        RETURN;
    END IF;

    IF v_ts_out < v_thoi_gian_vao THEN
        p_Code := 'INVALID_CHECKOUT_TIME';
        p_Message := 'Thời gian check-out phải >= thời gian check-in';
        RETURN;
    END IF;

    -- Include ThoiGianVao in predicate for partition pruning on partitioned CHECK_IN
    UPDATE CHECK_IN
    SET ThoiGianRa = v_ts_out
    WHERE MaCheckIn = v_ma_ci
      AND ThoiGianVao = v_thoi_gian_vao
      AND ThoiGianRa IS NULL;

    p_Success := TRUE;
    p_MaCheckIn := v_ma_ci;
    p_Code := 'CHECKOUT_OK';
    p_Message := 'Check-out thành công';
END;
$$;

COMMIT;
