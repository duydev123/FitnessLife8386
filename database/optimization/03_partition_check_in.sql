-- ============================================================================
-- STEP 5.3: RANGE PARTITIONING CHO BẢNG CHECK_IN (S2)
-- Phân vùng theo tháng trên ThoiGianVao + BẢO TOÀN TÍNH DUY NHẤT TOÀN CỤC
-- của MaCheckIn thông qua bảng quản lý định danh CHECK_IN_GLOBAL_ID + Trigger.
-- ============================================================================

BEGIN;

-- 1. Lưu tổng số dòng & checksum trước khi migrate để đối chiếu toàn vẹn
CREATE TEMP TABLE tmp_ci_before AS
SELECT
    COUNT(*) AS row_count,
    COALESCE(SUM(hashtext(MaCheckIn || '|' || MaHoiVien || '|' || MaChiNhanh || '|' || ThoiGianVao::text)::bigint), 0) AS checksum
FROM CHECK_IN;

-- 2. Tạo bảng quản lý định danh toàn cục cho MaCheckIn
CREATE TABLE CHECK_IN_GLOBAL_ID (
    MaCheckIn   VARCHAR(25) PRIMARY KEY,
    ThoiGianVao TIMESTAMP   NOT NULL
);

CREATE INDEX idx_ci_gid_thoigian ON CHECK_IN_GLOBAL_ID (ThoiGianVao);

INSERT INTO CHECK_IN_GLOBAL_ID (MaCheckIn, ThoiGianVao)
SELECT MaCheckIn, ThoiGianVao FROM CHECK_IN;

-- 3. Tạo bảng partitioned mới giữ nguyên ràng buộc nghiệp vụ & FK
CREATE TABLE CHECK_IN_PART (
    MaCheckIn       VARCHAR(25)   NOT NULL,
    MaHoiVien       VARCHAR(15)   NOT NULL
                    REFERENCES HOI_VIEN(MaHoiVien) ON UPDATE CASCADE ON DELETE RESTRICT,
    MaChiNhanh      VARCHAR(10)   NOT NULL
                    REFERENCES CHI_NHANH(MaChiNhanh) ON UPDATE CASCADE ON DELETE RESTRICT,
    ThoiGianVao     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ThoiGianRa      TIMESTAMP     NULL,
    CuaKiemSoat     VARCHAR(50)   NOT NULL CHECK (LENGTH(TRIM(CuaKiemSoat)) > 0),
    ThietBi         VARCHAR(50)   NOT NULL CHECK (LENGTH(TRIM(ThietBi)) > 0),
    CONSTRAINT PK_CHECK_IN_PART PRIMARY KEY (MaCheckIn, ThoiGianVao),
    CONSTRAINT CK_CI_PART_ThoiGian CHECK (ThoiGianRa IS NULL OR ThoiGianRa >= ThoiGianVao)
) PARTITION BY RANGE (ThoiGianVao);

-- 4. Tạo các partition theo tháng (từ 2024-12 đến 2027-03) + DEFAULT partition
DO $$
DECLARE
    v_start DATE := DATE '2024-12-01';
    v_end   DATE := DATE '2027-04-01';
    v_cur   DATE := v_start;
    v_next  DATE;
    v_part  TEXT;
BEGIN
    WHILE v_cur < v_end LOOP
        v_next := (v_cur + INTERVAL '1 month')::date;
        v_part := 'check_in_' || to_char(v_cur, 'YYYY_MM');
        EXECUTE format(
            'CREATE TABLE %I PARTITION OF CHECK_IN_PART FOR VALUES FROM (%L) TO (%L)',
            v_part, v_cur::text, v_next::text
        );
        v_cur := v_next;
    END LOOP;
END $$;

CREATE TABLE check_in_default PARTITION OF CHECK_IN_PART DEFAULT;

-- 5. Di chuyển toàn bộ dữ liệu từ CHECK_IN sang CHECK_IN_PART
INSERT INTO CHECK_IN_PART (MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, ThoiGianRa, CuaKiemSoat, ThietBi)
SELECT MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, ThoiGianRa, CuaKiemSoat, ThietBi
FROM CHECK_IN;

-- 6. Đối chiếu số dòng và checksum (không chỉ kiểm tra COUNT(*))
DO $$
DECLARE
    v_before RECORD;
    v_after_cnt BIGINT;
    v_after_chk BIGINT;
    v_gid_cnt BIGINT;
BEGIN
    SELECT * INTO v_before FROM tmp_ci_before;
    SELECT
        COUNT(*),
        COALESCE(SUM(hashtext(MaCheckIn || '|' || MaHoiVien || '|' || MaChiNhanh || '|' || ThoiGianVao::text)::bigint), 0)
    INTO v_after_cnt, v_after_chk
    FROM CHECK_IN_PART;

    SELECT COUNT(*) INTO v_gid_cnt FROM CHECK_IN_GLOBAL_ID;

    IF v_before.row_count <> v_after_cnt OR v_before.checksum <> v_after_chk OR v_gid_cnt <> v_after_cnt THEN
        RAISE EXCEPTION 'Migration CHECK_IN data mismatch! Before=(%, %), After=(%, %), GID=%',
            v_before.row_count, v_before.checksum, v_after_cnt, v_after_chk, v_gid_cnt;
    END IF;
    RAISE NOTICE 'CHECK_IN migration verified: % rows, checksum=%, global_id_count=%', v_after_cnt, v_after_chk, v_gid_cnt;
END $$;

-- 7. Hoán đổi bảng & khôi phục index
DROP TABLE CHECK_IN;
ALTER TABLE CHECK_IN_PART RENAME TO CHECK_IN;

CREATE INDEX idx_ci_hoivien_thoigian
    ON CHECK_IN (MaHoiVien, ThoiGianVao DESC)
    INCLUDE (MaChiNhanh, ThoiGianRa, CuaKiemSoat, ThietBi);

CREATE INDEX idx_ci_thoigian_chinhanh
    ON CHECK_IN (ThoiGianVao, MaChiNhanh)
    INCLUDE (MaHoiVien, ThoiGianRa);

-- 8. Trigger đồng bộ & bảo toàn tính duy nhất toàn cục MaCheckIn trên mọi partition
CREATE OR REPLACE FUNCTION fn_sync_checkin_global_id()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO CHECK_IN_GLOBAL_ID (MaCheckIn, ThoiGianVao)
        VALUES (NEW.MaCheckIn, NEW.ThoiGianVao);
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.MaCheckIn IS DISTINCT FROM NEW.MaCheckIn THEN
            DELETE FROM CHECK_IN_GLOBAL_ID WHERE MaCheckIn = OLD.MaCheckIn;
            INSERT INTO CHECK_IN_GLOBAL_ID (MaCheckIn, ThoiGianVao)
            VALUES (NEW.MaCheckIn, NEW.ThoiGianVao);
        ELSIF OLD.ThoiGianVao IS DISTINCT FROM NEW.ThoiGianVao THEN
            UPDATE CHECK_IN_GLOBAL_ID
            SET ThoiGianVao = NEW.ThoiGianVao
            WHERE MaCheckIn = NEW.MaCheckIn;
        END IF;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        DELETE FROM CHECK_IN_GLOBAL_ID WHERE MaCheckIn = OLD.MaCheckIn;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_checkin_global_id
BEFORE INSERT OR UPDATE OF MaCheckIn, ThoiGianVao OR DELETE ON CHECK_IN
FOR EACH ROW
EXECUTE FUNCTION fn_sync_checkin_global_id();

COMMIT;

VACUUM ANALYZE CHECK_IN;
VACUUM ANALYZE CHECK_IN_GLOBAL_ID;
