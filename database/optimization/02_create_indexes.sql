-- ============================================================================
-- STEP 5.2: INDEXING OPTIMIZATION (S1)
-- Mỗi index gắn với kịch bản truy vấn cụ thể (Q01-Q08), không dùng hàm
-- non-immutable (CURRENT_DATE/NOW()) trong Partial Index predicate.
-- ============================================================================

-- 1. Q01 & Q02: Kiểm tra gói tập đang hiệu lực của hội viên (Partial + Covering Index)
CREATE INDEX IF NOT EXISTS idx_dkg_hoivien_active
    ON DANG_KY_GOI (MaHoiVien, NgayBatDau, NgayKetThuc)
    INCLUDE (MaGoi)
    WHERE TrangThai = 'Đang hiệu lực';

-- 2. Q03: Tra cứu lịch sử check-in theo hội viên sắp xếp mới nhất (Covering Index)
CREATE INDEX IF NOT EXISTS idx_ci_hoivien_thoigian
    ON CHECK_IN (MaHoiVien, ThoiGianVao DESC)
    INCLUDE (MaChiNhanh, ThoiGianRa, CuaKiemSoat, ThietBi);

-- 3. Q04 & Q05: Thống kê check-in theo tháng & hiện diện tại chi nhánh (Covering Index)
CREATE INDEX IF NOT EXISTS idx_ci_thoigian_chinhanh
    ON CHECK_IN (ThoiGianVao, MaChiNhanh)
    INCLUDE (MaHoiVien, ThoiGianRa);

-- 4. Q06 & Q07: Báo cáo doanh thu hóa đơn đã thanh toán (Partial + Covering Index)
CREATE INDEX IF NOT EXISTS idx_hd_paid_ngaylap_cn
    ON HOA_DON (NgayLap, MaChiNhanh, KenhLap)
    INCLUDE (TongTien, GiamGia, ThanhTien)
    WHERE TrangThai = 'Đã thanh toán';

-- 5. Q08: Tra cứu tổng chi tiêu lịch sử của hội viên (Partial + Covering Index)
CREATE INDEX IF NOT EXISTS idx_hd_hoivien_paid
    ON HOA_DON (MaHoiVien)
    INCLUDE (ThanhTien)
    WHERE TrangThai = 'Đã thanh toán';

-- Cập nhật thống kê & visibility map để hỗ trợ Index-Only Scan
VACUUM ANALYZE DANG_KY_GOI;
VACUUM ANALYZE CHECK_IN;
VACUUM ANALYZE HOA_DON;
