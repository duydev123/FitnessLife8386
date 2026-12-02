# DEPENDENCY REGISTRY — HOÀNG (BƯỚC 5 & BƯỚC 6)

Mọi dependency tạm dưới đây là **TEMPORARY DEPENDENCY — BENCHMARK ONLY**, được giữ ở mức tối thiểu tuyệt đối và cô lập trong `database/hoang_dependencies/`. Không tạo dependency tạm cho phần việc của Khánh (Hoa hồng PT, Overbooking PT) vì không cần thiết để hoàn thành Bước 5–6.

| Dependency ID | Thành viên sở hữu | Lý do cần bổ sung | File nguồn / Commit | File patch / tạo mới | Giả định | Phạm vi ảnh hưởng | Trạng thái | Hướng dẫn thay thế chính thức |
|---|---|---|---|---|---|---|---|---|
| **DEP-01** | Huy | Tái sử dụng Trigger & Function hóa đơn/hạng | `database/step3_hoadon_hang.sql` (`d8287fb`) | Nạp từ `origin/feat/huy-physical-db` vào DB thực nghiệm | Giữ nguyên logic Huy | DB thực nghiệm S0–S3 | Đã chạy & PASS `test_step3_hoadon_hang.sql` | Khi nhánh Huy merge vào `main`, dùng trực tiếp từ `main` |
| **DEP-02** | Huy | Tái sử dụng Seed Data quy mô lớn | `database/step4_seed_data.py` (`d8287fb`) | Chạy từ `origin/feat/huy-physical-db` | Seed = 42 | DB thực nghiệm S0–S3 | Đã chạy; đang kiểm chứng toàn vẹn đầy đủ | Khi nhánh Huy merge vào `main`, dùng trực tiếp từ `main` |
| **DEP-03** | Nhóm / Backend | Chưa có Stored Function check-in trọn gói để đo transaction latency (Q02) | N/A | `temporary_functions/01_checkin_procedure.sql` | Kiểm tra `HOI_VIEN`, `CHI_NHANH` (`'Đang hoạt động'`), `DANG_KY_GOI` (`'Đang hiệu lực'` & `CURRENT_DATE BETWEEN NgayBatDau AND NgayKetThuc`) | Q02 & Concurrency Load Test | Tạm thời (Benchmark only) | Thay bằng SP/API check-in chính thức của nhóm |
| **DEP-04** | Duỹ / Nhóm | `CHI_NHANH` trong `table.sql` chưa có cột `SucChua` | `database/table.sql` (`e2eb407`) | `temporary_functions/04_branch_capacity_ref.sql` | Sức chứa giả lập 200 người/chi nhánh; Q05 tính số hội viên đang hiện diện (`COUNT(DISTINCT MaHoiVien)`) | Q05 benchmark | Tạm thời (Benchmark only) | Nếu nhóm bổ sung cột `SucChua` vào `CHI_NHANH`, đọc trực tiếp từ `CHI_NHANH` |
