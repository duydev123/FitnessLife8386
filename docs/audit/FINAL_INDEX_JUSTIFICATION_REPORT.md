# Báo cáo Chứng minh Chỉ mục (`FINAL_INDEX_JUSTIFICATION_REPORT.md`)

| Tên Index | Bảng | Cột & Loại Index | Workload hỗ trợ | Shared Buffers (`S0 -> S1`) | Lý do giữ lại |
|---|---|---|---|---|---|
| `idx_dkg_hoivien_active` | `DANG_KY_GOI` | `(MaHoiVien, NgayBatDau, NgayKetThuc) INCLUDE (MaGoi) WHERE TrangThai='Đang hiệu lực'` | `Q01`, `Q02` (`sp_checkin`) | `813 -> 8` | Giảm 99% thời gian kiểm tra gói hợp lệ |
| `idx_ci_hoivien_thoigian` | `CHECK_IN` | `(MaHoiVien, ThoiGianVao DESC) INCLUDE (MaChiNhanh, ThoiGianRa, CuaKiemSoat, ThietBi)` | `Q03` | `4,070 -> 9` | Covering index cho lịch sử hội viên (`243x` speedup) |
| `idx_ci_thoigian_chinhanh` | `CHECK_IN` | `(ThoiGianVao, MaChiNhanh) INCLUDE (MaHoiVien, ThoiGianRa)` | `Q04`, `Q05` | `3,993 -> 11` (`Q05`) | Covering index cho mật độ theo khung giờ |
| `idx_hd_paid_ngaylap_cn` | `HOA_DON` | `(NgayLap, MaChiNhanh, KenhLap) INCLUDE (TongTien, GiamGia, ThanhTien) WHERE TrangThai='Đã thanh toán'` | `Q06`, `Q07` | `1,269 -> 173` (`Q07`) | Partial covering index cho báo cáo doanh thu |
| `idx_hd_hoivien_paid` | `HOA_DON` | `(MaHoiVien) INCLUDE (ThanhTien) WHERE TrangThai='Đã thanh toán'` | `Q08` | `1,274 -> 13` | Index-Only Scan cho tổng chi tiêu hội viên |

- **Xác minh:** **0** index trùng lặp trên tất cả 4 giai đoạn; không dùng `enable_seqscan = off`.

