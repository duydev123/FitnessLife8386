# Báo cáo Tổng hợp Thiết kế Cơ sở dữ liệu Vật lý (`FINAL_PHYSICAL_DATABASE_DESIGN_REPORT.md`)

## 1. Mục tiêu
Chứng minh hiệu quả tối ưu vật lý trên PostgreSQL `16.16` cho hệ thống **FitnessLife8386** qua 4 giai đoạn (`S0` -> `S1` -> `S2` -> `S3`) mà vẫn giữ nguyên 100% ràng buộc toàn vẹn, bảo mật `SEC-01`, schema xác thực (`step8`), `DEC-09`, `DEC-10`, và `F-03`.

## 2. Môi trường thực nghiệm
- Docker `fitnesslife-postgres-audit` (`PostgreSQL 16.16`, `UTF8`, `Etc/UTC`, `shared_buffers = 128MB`, `work_mem = 4MB`, `effective_cache_size = 4GB`, `max_connections = 100`) trên `Windows 11` (`12` CPUs).

## 3. Workload (`Q01`–`Q08`) & Thiết kế vật lý ban đầu (`S0`)
- Gồm kiểm tra gói hiệu lực (`Q01`), `sp_checkin` chính thức (`Q02`), lịch sử check-in (`Q03`), thống kê check-in tháng (`Q04`), mật độ chi nhánh (`Q05`), doanh thu tháng (`Q06`, `Q07`), và tổng chi tiêu hội viên (`Q08`).
- `S0` giữ toàn bộ 24 bảng lõi/Auth/UI, khóa ngoại, trigger, và `sp_checkin`/`sp_checkout`, không có 5 index tùy chọn và không có MV.

## 4–7. Tối ưu Chỉ mục (`S1`), Phân vùng (`S2`) & Materialized Views (`S3`)
- **`S1`:** 5 partial/covering index (`idx_dkg_hoivien_active`, `idx_ci_hoivien_thoigian`, `idx_ci_thoigian_chinhanh`, `idx_hd_paid_ngaylap_cn`, `idx_hd_hoivien_paid`), tiêu tốn `+50.37 MB`.
- **`S2`:** Partition `CHECK_IN` theo tháng (`ThoiGianVao`), kết hợp `CHECK_IN_GLOBAL_ID` & `CHECK_IN_ACTIVE`, cộng thêm `+9.89 MB`.
- **`S3`:** `mv_thong_ke_checkin_thang` & `mv_doanh_thu_thang_chinhanh` (`0.19 MB`, refresh `CONCURRENTLY` trong `671.38 ms`).

## 8–10. Phương pháp, Kết quả `S0`–`S3` & Execution Plan
- `3` lần warm-up + `30` lần đo thực tế (`warm-cache`), SHA-256 fingerprint trùng khớp 100% trên mọi truy vấn đọc.
- `Q01` (`114.41x`), `Q03` (`243.72x` ở `S1`), `Q04` (`8,294.88x` ở `S3`), `Q05` (`33.32x`), `Q06` (`289.82x` ở `S3`), `Q07` (`216.65x` ở `S3`), `Q08` (`146.48x`), `Q02 sp_checkin` (`1.24x`, `1.2817 ms`).
- Tham chiếu biểu đồ: `database/step6_benchmark/charts/final/01_q01_q08_execution_time.png` đến `10_mv_refresh_cost.png`.

## 11–14. Chi phí Lưu trữ, Chi phí Ghi, Đồng thời & Mục tiêu 50 ms
- Tổng dung lượng tăng từ `172.88 MB` (`S0`) lên `233.33 MB` (`S3`, `+60.45 MB`).
- **Logical Buffer Accesses (`Shared Hits`, `Shared Reads = 0`):** `Q01` (`813 -> 8`), `Q03` (`4,070 -> 9 -> 24`), `Q04` (`3,992 -> 3,284 -> 4`), `Q05` (`3,993 -> 11`), `Q06` (`1,268 -> 8`), `Q07` (`1,269 -> 173 -> 4`), `Q08` (`1,274 -> 13`).
- Ghi đơn lẻ `sp_checkin + sp_checkout` đạt `2.114–2.470 ms`; hóa đơn tăng nhẹ `7.508 -> 7.842 ms`.
- Đồng thời **1 chi nhánh (`CN01`)** đạt `0.0%` lỗi trên cả `S0`, `S1`, `S2`, `S3` đến `50` clients; mục tiêu `P95 < 50 ms` đạt tại **1 và 5 clients** (`35.96–47.93 ms`), vượt `50 ms` từ **10–50 clients** do tuần tự hóa khóa chi nhánh `CN01`. Khi chạy bổ sung **đa chi nhánh (`12` CN)** ở `50` clients, `S2` đạt **`1,303.68 TPS`, `P95 = 46.87 ms < 50 ms`** và `S3` đạt **`1,245.33 TPS`, `P95 = 49.49 ms < 50 ms`** (`0.0%` lỗi).

## 15–16. Đánh đổi, Hạn chế & Kết luận
- `S2` làm `Q03` chậm nhẹ so với `S1` (`0.0545 -> 0.0785 ms`) vì thiếu `ThoiGianVao` trong `WHERE`; `S3` không real-time nếu chưa refresh MV.
- **Kết luận:** Nên giữ đầy đủ kiến trúc **`S3`** (chỉ mục `S1` + partition `S2` cho quản trị vòng đời `CHECK_IN` + 2 MV `S3` cho báo cáo tháng kèm lịch `REFRESH MATERIALIZED VIEW CONCURRENTLY`).

