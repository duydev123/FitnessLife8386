-- ============================================================================
-- TEMPORARY DEPENDENCY — BENCHMARK ONLY
-- Sở hữu nghiệp vụ chính thức: Duỹ / Nhóm (bảng CHI_NHANH chưa có cột SucChua)
-- Mục đích: Bảng tham chiếu sức chứa giả định cho báo cáo tỷ lệ lấp đầy Q07.
-- ============================================================================

CREATE TABLE IF NOT EXISTS HOANG_TEMP_SUC_CHUA_CHI_NHANH (
    MaChiNhanh   VARCHAR(10) PRIMARY KEY REFERENCES CHI_NHANH(MaChiNhanh) ON DELETE CASCADE,
    SucChuaToiDa INTEGER NOT NULL CHECK (SucChuaToiDa > 0)
);

INSERT INTO HOANG_TEMP_SUC_CHUA_CHI_NHANH (MaChiNhanh, SucChuaToiDa)
SELECT MaChiNhanh, 200
FROM CHI_NHANH
ON CONFLICT (MaChiNhanh) DO NOTHING;

