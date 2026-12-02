# BÁO CÁO BƯỚC 5: TỐI ƯU HÓA CƠ SỞ DỮ LIỆU MỨC VẬT LÝ (HOÀNG)

## 5.1. Mục tiêu tối ưu
- **Bài toán 1 (Check-in & Tra cứu tốc độ cao):** Quy trình check-in (Q01, Q02, Q03, Q05) tập trung vào giờ cao điểm 17h–20h tại 12 chi nhánh. Mục tiêu giao dịch check-in đạt **p95 < 50 ms**.
- **Bài toán 3 (Báo cáo thống kê & Doanh thu):** Các truy vấn tổng hợp (Q04, Q06, Q07) trên `CHECK_IN` (350.000 dòng) và `HOA_DON` (80.000 dòng) ở S0 phải quét toàn bảng (`Q04: 804,871 ms`, `Q06: 77,706 ms`). Mục tiêu giảm thời gian phản hồi xuống mức dưới 1 ms mà vẫn bảo toàn tính nhất quán.

---

## 5.2. Thiết kế Index (`database/step5_optimization/02_create_indexes.sql`)

Mỗi index gắn với truy vấn cụ thể (Q01–Q08), không dùng hàm non-immutable (`CURRENT_DATE`/`NOW()`) trong Partial Index predicate:

| Tên Index | Bảng | Loại Index | Key Columns | Included Columns | Partial Predicate | Query hỗ trợ | Trade-off |
|---|---|---|---|---|---|---|---|
| `idx_dkg_hoivien_active` | `DANG_KY_GOI` | Partial + Covering B-tree | `(MaHoiVien, NgayBatDau, NgayKetThuc)` | `(MaGoi)` | `WHERE TrangThai = 'Đang hiệu lực'` | **Q01, Q02** | Giảm kích thước index vì chỉ index gói đang hiệu lực |
| `idx_ci_hoivien_thoigian` | `CHECK_IN` | Composite + Covering B-tree | `(MaHoiVien, ThoiGianVao DESC)` | `(MaChiNhanh, ThoiGianRa, CuaKiemSoat, ThietBi)` | - | **Q03** | Hỗ trợ `Index-Only Scan`, tăng chi phí ghi `CHECK_IN` nhẹ |
| `idx_ci_thoigian_chinhanh` | `CHECK_IN` | Composite + Covering B-tree | `(ThoiGianVao, MaChiNhanh)` | `(MaHoiVien, ThoiGianRa)` | - | **Q04, Q05** | Tối ưu lọc khoảng thời gian & hiện diện (`COUNT(DISTINCT MaHoiVien)`) |
| `idx_hd_paid_ngaylap_cn` | `HOA_DON` | Partial + Covering B-tree | `(NgayLap, MaChiNhanh, KenhLap)` | `(TongTien, GiamGia, ThanhTien)` | `WHERE TrangThai = 'Đã thanh toán'` | **Q06, Q07** | Loại bỏ hóa đơn hủy/chưa thanh toán khỏi index |
| `idx_hd_hoivien_paid` | `HOA_DON` | Partial + Covering B-tree | `(MaHoiVien)` | `(ThanhTien)` | `WHERE TrangThai = 'Đã thanh toán'` | **Q08** | Hỗ trợ `Index-Only Scan` khi tra cứu tổng chi tiêu hội viên |

---

## 5.3. Thiết kế Partitioning & Bảo toàn tính duy nhất toàn cục (`03_partition_check_in.sql`)

### 5.3.1. Phân vùng `CHECK_IN` + Bảo toàn Global Uniqueness của `MaCheckIn`
- **Chiến lược:** PostgreSQL Declarative `RANGE` Partitioning theo tháng trên cột `ThoiGianVao` (28 partition từ `2024-12` đến `2027-03` + `check_in_default`).
- **Vấn đề kỹ thuật:** PostgreSQL yêu cầu `PRIMARY KEY` trên bảng partitioned phải chứa partition key (`PRIMARY KEY (MaCheckIn, ThoiGianVao)`), điều này **không tự động ngăn được trùng `MaCheckIn` giữa hai partition khác nhau**.
- **Giải pháp triển khai:** Tạo bảng quản lý định danh toàn cục `CHECK_IN_GLOBAL_ID (MaCheckIn VARCHAR(25) PRIMARY KEY, ThoiGianVao TIMESTAMP NOT NULL)` kết hợp Row-Level Trigger `trg_checkin_global_id` (`BEFORE INSERT OR UPDATE OF MaCheckIn, ThoiGianVao OR DELETE ON CHECK_IN`):
  - `INSERT` trùng `MaCheckIn` trên hai partition khác nhau bị chặn ngay với `SQLSTATE 23505` (`unique_violation`).
  - `Concurrent INSERT` từ 2 session: Session B đợi lock trên PK `CHECK_IN_GLOBAL_ID`; nếu Session A `COMMIT` thì B bị từ chối (`23505`), nếu A `ROLLBACK` thì B `COMMIT` thành công.
  - `UPDATE ThoiGianVao` chuyển dòng sang partition khác hoạt động bình thường và đồng bộ `CHECK_IN_GLOBAL_ID`.
- **Trade-off:** Tốn thêm `28,023 MB` dung lượng cho `CHECK_IN_GLOBAL_ID` và chi phí 1 thao tác PK lookup khi ghi `CHECK_IN`.
- **Bảo toàn dữ liệu & Bảo trì:** Đối chiếu `COUNT(*) = 350.000`, checksum `SUM(hashtext(...)) = -260676840183`, và `CHECK_IN_GLOBAL_ID = 350.000`. Hàm `fn_hoang_tao_partition_checkin_thang(DATE)` (`07_partition_maintenance.sql`) tạo partition tháng mới.

### 5.3.2. Đánh giá phân vùng `HOA_DON` (Kết luận: Không phân vùng ở giai đoạn hiện tại)
- `HOA_DON.MaHoaDon` đang được 3 bảng con tham chiếu Foreign Key (`CHI_TIET_SAN_PHAM`, `CHI_TIET_DICH_VU`, `DANG_KY_GOI`). Phân vùng `HOA_DON` theo `NgayLap` đòi hỏi sửa PK/FK của 4 bảng (phá vỡ `table.sql`).
- Quy mô hiện tại 80.000 dòng (`11,758 MB`); ưu tiên Index (S1) + Materialized View (S3) đã giảm Q06 từ `77,706 ms` xuống `0,121 ms` mà không chạm PK/FK.

---

## 5.4. Tối ưu báo cáo & Hiện diện chi nhánh (`05_reporting_views.sql`)

- **Thống kê check-in theo tháng (`mv_thong_ke_checkin_thang`):** Tổng hợp từ `CHECK_IN` theo `(Thang, MaChiNhanh)` với `UNIQUE INDEX (Thang, MaChiNhanh)`, hỗ trợ `REFRESH MATERIALIZED VIEW CONCURRENTLY` (`693,308 ms`).
- **Doanh thu (`mv_doanh_thu_thang_chinhanh`):** Tổng hợp từ `HOA_DON` (`TrangThai = 'Đã thanh toán'`) theo `(Thang, MaChiNhanh, KenhLap)` với `UNIQUE INDEX`, refresh `CONCURRENTLY` trong `129,098 ms`.
- **Thống kê hiện diện tại chi nhánh (Q05):** Sử dụng `ThoiGianVao`, `ThoiGianRa` và `COUNT(DISTINCT ci.MaHoiVien)` tại thời điểm $T$ (`ci.ThoiGianVao >= T::date AND ci.ThoiGianVao <= T AND (ci.ThoiGianRa IS NULL OR ci.ThoiGianRa > T)`), loại bỏ đếm trùng khi một hội viên check-in nhiều lần chưa check-out, kết hợp bảng tham chiếu giả lập `HOANG_TEMP_SUC_CHUA_CHI_NHANH` (200 người/chi nhánh) do `CHI_NHANH` chưa có cột `SucChua`.
