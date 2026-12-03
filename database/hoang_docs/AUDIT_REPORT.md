# AUDIT REPORT — FITNESSLIFE8386 (DATABASE LAYER)

- **Người thực hiện:** Hoàng (Bước 5 & Bước 6 — Optimization & Benchmarking)
- **Ngày cập nhật:** 2026-12-03
- **Nhánh làm việc:** `feat/hoang-optimization-benchmark`
- **Base commit (`main`):** `e2eb407` (`add table script`)
- **Dependency commit (`origin/feat/huy-physical-db`):** `d8287fb` (`feat(db): add step3 triggers/functions and step4 large-scale seed data`)

> **Phân biệt phạm vi kiểm toán:**
> - **Static Audit (Kiểm toán tĩnh):** Đọc và phân tích mã nguồn DDL (`table.sql`), Trigger/Function (`step3_hoadon_hang.sql`), Seed Script (`step4_seed_data.py`).
> - **Runtime Verification (Kiểm chứng thực thi):** Chạy thực tế trên PostgreSQL 16.4 cô lập, kiểm tra toàn vẹn dữ liệu và thu thập Actual Execution Plan (`EXPLAIN ANALYZE BUFFERS`). Mọi đánh giá hiệu năng đều phải đối chiếu với kết quả Runtime Verification.

---

## 1. Repository Inventory (Static Audit)

| File | Nhánh | Trạng thái quyền sở hữu | Vai trò |
|---|---|---|---|
| `database/readme.md` | `main` | READ-ONLY (Nhóm) | Quy ước đặt tên file |
| `database/table.sql` | `main` | READ-ONLY (Duỹ) | DDL 17 bảng vật lý (227 dòng) |
| `database/step3_hoadon_hang.sql` | `origin/feat/huy-physical-db` | READ-ONLY (Huy) | Trigger/Function đồng bộ hóa đơn & hạng hội viên |
| `database/step4_seed_data.py` | `origin/feat/huy-physical-db` | READ-ONLY (Huy) | Script sinh dữ liệu giả lập quy mô lớn |
| `database/test_step3_hoadon_hang.sql` | `origin/feat/huy-physical-db` | READ-ONLY (Huy) | Script kiểm thử Step 3 |
| Phần việc của Khánh (Overbooking PT, Hoa hồng PT) | Chưa có trên `origin` | N/A | Ngoài phạm vi Bước 5–6 của Hoàng (không tạo dependency tạm) |

---

## 2. Schema Inventory (`database/table.sql` — Static Audit)

`database/table.sql` định nghĩa **17 bảng** chuẩn PostgreSQL với đầy đủ PK, FK, UNIQUE, CHECK, NOT NULL, DEFAULT và cột sinh tự động (`GENERATED ALWAYS AS ... STORED`):
1. `HANG_HOI_VIEN` (dòng 1–6), `HOI_VIEN` (dòng 8–21), `CHI_NHANH` (dòng 23–33 — **lưu ý:** chưa có cột `SucChua`), `NHAN_VIEN` (dòng 35–49), `LICH_SU_CONG_TAC` (dòng 51–63).
2. `GOI_DICH_VU` (dòng 65–71), `SAN_PHAM` (dòng 73–79), `TON_KHO` (dòng 81–88), `PHIEU_CHUYEN_KHO` (dòng 90–103), `CHI_TIET_PHIEU_CHUYEN_KHO` (dòng 105–113).
3. `HOA_DON` (dòng 115–141), `CHI_TIET_SAN_PHAM` (dòng 143–152), `CHI_TIET_DICH_VU` (dòng 154–163), `DANG_KY_GOI` (dòng 165–178).
4. `LICH_LAM_VIEC_PT` (dòng 180–192), `LICH_HEN_PT` (dòng 194–214), `CHECK_IN` (dòng 216–227 — có `ThoiGianVao TIMESTAMP` và `ThoiGianRa TIMESTAMP NULL`).

---

## 3. Existing Index Inventory (Static Audit)

Trong `database/table.sql`, chỉ có các index tự động sinh ra từ `PRIMARY KEY` và `UNIQUE`. Các secondary index phục vụ truy vấn tìm kiếm, lọc theo thời gian/trạng thái chưa được tạo ở Bước 2 (đây là phạm vi thiết kế của Bước 5).

---

## 4. Business Logic & Seed Script Audit (Static Audit)

### 4.1. `database/step3_hoadon_hang.sql` (Huy)
- **Nội dung:** Định nghĩa 7 Function và 6 Trigger đồng bộ `TongTien`, `ThanhTien`, `NgayKetThuc`, `TongChiTieuNam`, `DiemTichLuy`, `MaHang`, và kích hoạt/hủy `DANG_KY_GOI`.
- **Trạng thái kiểm chứng:** Cần chạy thực tế DDL + `step3_hoadon_hang.sql` + `test_step3_hoadon_hang.sql` trên DB thực nghiệm trước khi xác nhận hoạt động.

### 4.2. `database/step4_seed_data.py` (Huy)
- **Nội dung:** Sinh 75.000 `HOI_VIEN`, 80.000 `HOA_DON`, 75.000 `DANG_KY_GOI`, 75.000 `LICH_HEN_PT`, 350.000 `CHECK_IN` (tổng 17 bảng), dùng `Faker.seed(42)`, `random.seed(42)` và `COPY FROM STDIN`.
- **Rủi ro phát hiện (`AUD-08`):** Hàm `main()` thực thi `SET session_replication_role = 'replica';` trước khi nạp và `SET session_replication_role = 'origin';` sau khi nạp. Khi ở chế độ `replica`, PostgreSQL tạm thời **bỏ qua Trigger nghiệp vụ và kiểm tra Foreign Key**. Vì vậy, bắt buộc phải kiểm tra toàn diện tính toàn vẹn dữ liệu (orphan FK, duplicate, thuộc tính suy diễn, tổng tiền hóa đơn) và xác nhận `session_replication_role` / toàn bộ Trigger đã bật lại (`origin`) trước khi dùng dataset cho benchmark.

---

## 5. Danh sách vấn đề & Cơ hội tối ưu (Audit Findings)

| ID | Phân loại / Mức độ | File / Vị trí | Mô tả & Nguyên nhân (Static Audit) | Ảnh hưởng / Lưu ý Runtime | Sở hữu | Trạng thái |
|---|---|---|---|---|---|---|
| **AUD-01** | **Optimization Opportunity** (High) | `database/table.sql` (dòng 216–227) | `CHECK_IN` chưa có secondary index cho `(MaHoiVien, ThoiGianVao)` và `(ThoiGianVao, MaChiNhanh)` (dự kiến cần tối ưu ở Bước 5) | Cần đo bằng Actual Execution Plan ở Baseline S0 để xác nhận chi phí quét bảng trên 350k dòng | Hoàng (Step 5) | Chờ S0 Baseline & S1 Index |
| **AUD-02** | **Optimization Opportunity** (High) | `database/table.sql` (dòng 165–178) | `DANG_KY_GOI` chưa có secondary index cho `(MaHoiVien, TrangThai, NgayBatDau, NgayKetThuc)` | Cần đo bằng Actual Execution Plan ở S0 (Q01, Q02) trước khi kết luận bottleneck | Hoàng (Step 5) | Chờ S0 Baseline & S1 Index |
| **AUD-03** | **Optimization Opportunity** (High) | `database/table.sql` (dòng 115–141) | `HOA_DON` chưa có secondary index cho `(TrangThai, NgayLap, MaChiNhanh)` | Cần đo bằng Actual Execution Plan ở S0 (Q06, Q07) trước khi kết luận bottleneck | Hoàng (Step 5) | Chờ S0 Baseline & S1 Index |
| **AUD-04** | **Medium** | `database/table.sql` (dòng 23–33) | `CHI_NHANH` chưa có cột `SucChua` | Không tính trực tiếp `%` lấp đầy từ `table.sql`; Q05 dùng `COUNT(DISTINCT MaHoiVien)` đang hiện diện + bảng sức chứa giả lập tạm | Duỹ / Nhóm | Cô lập trong `hoang_dependencies/` |
| **AUD-05** | **Medium** | `database/table.sql` (dòng 217) | `CHECK_IN` có `PRIMARY KEY (MaCheckIn)` đơn cột | Khi Partition `CHECK_IN` theo `ThoiGianVao`, PostgreSQL yêu cầu PK bảng partitioned phải gồm `(MaCheckIn, ThoiGianVao)` — cần cơ chế bổ sung để bảo toàn tính duy nhất toàn cục của `MaCheckIn` | Hoàng (Step 5) | Xử lý bằng bảng định danh toàn cục + trigger ở S2 |
| **AUD-06** | **Medium** | `database/table.sql` (dòng 116) | `HOA_DON.MaHoaDon` được 3 bảng con FK tham chiếu | Partition `HOA_DON` theo `NgayLap` sẽ đòi hỏi sửa PK/FK của 4 bảng; cần đánh giá tính khả thi thay vì ép partition | Hoàng (Step 5) | Đánh giá ở Phase 8.2 |
| **AUD-07** | **Medium** | `step3_hoadon_hang.sql` (dòng 211) | `fn_capnhat_diem_hang_hoivien` cộng dồn `TongChiTieuNam` mà không kiểm tra năm hiện tại (`EXTRACT(YEAR FROM NgayLap) = EXTRACT(YEAR FROM CURRENT_DATE)`) như `step4_seed_data.py` | Có thể gây sai lệch thuộc tính suy diễn `TongChiTieuNam` và `MaHang` nếu cập nhật/thanh toán hóa đơn thuộc năm cũ | Huy | Ghi nhận trong `INTEGRATION_NOTES.md` |
| **AUD-08** | **High** | `step4_seed_data.py` (dòng 595–600) | Sử dụng `SET session_replication_role = 'replica'` trong quá trình bulk load | Vô hiệu hóa Trigger nghiệp vụ và kiểm tra Foreign Key khi nạp dữ liệu; nếu script lỗi giữa chừng hoặc sinh dữ liệu sai sẽ không bị chặn | Huy / Hoàng (QA) | Bắt buộc chạy Data Integrity Verification (Phase 5.3) |

---

## 6. Runtime Verification Summary (Cập nhật sau khi chạy thực tế)

| Hạng mục kiểm chứng | Kết quả thực tế | Bằng chứng |
|---|---|---|
| DDL (`database/table.sql`) | Đã chạy thành công 17 bảng trên `fitnesslife_hoang_s0` | Output `CREATE TABLE` x17 (`ON_ERROR_STOP=1`) |
| Triggers (`step3_hoadon_hang.sql` + `test_step3_hoadon_hang.sql`) | Đã chạy thực tế trên `fitnesslife_hoang_s0`, toàn bộ TEST 1A–6B đạt **PASS** | Log kiểm thử Step 3 |
| Seed Data (`step4_seed_data.py`) & Integrity Verification | Đang kiểm chứng đầy đủ 10 tiêu chí toàn vẹn trong `validate_data.py` | Xem Phase 5 |
