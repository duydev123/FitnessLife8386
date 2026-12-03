# WORKLOAD ANALYSIS — PHỤC VỤ THỰC NGHIỆM BƯỚC 5 & BƯỚC 6

> **Lưu ý:** Tài liệu này phục vụ thực nghiệm tối ưu hóa và benchmark của Hoàng (Bước 5 & Bước 6), đối chiếu chính xác với tên bảng, tên cột, kiểu dữ liệu và trạng thái nghiệp vụ trong `database/table.sql`.

---

## 1. Danh sách 8 kịch bản Workload Benchmark (Q01–Q08)

| Query ID | Kịch bản | Actor | Bảng liên quan | CRUD | Tần suất dự kiến | Peak Workload | Performance Target |
|---|---|---|---|---|---|---|---|
| **Q01** | Kiểm tra hiệu lực gói tập của hội viên | Hệ thống Check-in / Lễ tân | `DANG_KY_GOI`, `GOI_DICH_VU` | Read | Rất cao | 17h–20h | < 10 ms |
| **Q02** | Thực hiện check-in trọn gói | Hội viên / Cổng kiểm soát | `HOI_VIEN`, `CHI_NHANH`, `DANG_KY_GOI`, `CHECK_IN` | Read + Create | Rất cao | 17h–20h | **< 50 ms** (p95) |
| **Q03** | Tra cứu lịch sử check-in hội viên | Hội viên / Nhân viên | `CHECK_IN`, `CHI_NHANH` | Read | Cao | 17h–21h | < 15 ms |
| **Q04** | Thống kê check-in theo tháng | Quản lý vận hành | `CHECK_IN`, `CHI_NHANH` | Read (Aggregate) | Trung bình | Cuối tháng | < 30 ms |
| **Q05** | Thống kê số hội viên đang hiện diện tại chi nhánh | Quản lý chi nhánh | `CHI_NHANH`, `CHECK_IN`, (`HOANG_TEMP_SUC_CHUA_CHI_NHANH`) | Read (Aggregate) | Cao (giờ cao điểm) | 17h–20h | < 20 ms |
| **Q06** | Báo cáo doanh thu theo tháng | Ban giám đốc / Kế toán | `HOA_DON` | Read (Aggregate) | Trung bình | Cuối tháng | < 30 ms |
| **Q07** | Báo cáo doanh thu theo chi nhánh | Quản lý / Kế toán | `HOA_DON`, `CHI_NHANH` | Read (Aggregate) | Trung bình | Cuối ngày / Cuối tháng | < 30 ms |
| **Q08** | Tra cứu tổng chi tiêu hội viên | CSKH / Lễ tân / Kế toán | `HOI_VIEN`, `HANG_HOI_VIEN`, `HOA_DON` | Read (Aggregate) | Cao | Liên tục | < 15 ms |

---

## 2. Ma trận CRUD (CRUD Matrix)

| Bảng | Q01 (Hiệu lực gói) | Q02 (Check-in) | Q03 (Lịch sử CI) | Q04 (TK CI tháng) | Q05 (Hiện diện CN) | Q06 (DT tháng) | Q07 (DT CN) | Q08 (Chi tiêu HV) |
|---|---|---|---|---|---|---|---|---|
| `HOI_VIEN` | - | **R** | - | - | - | - | - | **R** |
| `HANG_HOI_VIEN` | - | - | - | - | - | - | - | **R** |
| `CHI_NHANH` | - | **R** | **R** | **R** | **R** | - | **R** | - |
| `GOI_DICH_VU` | **R** | - | - | - | - | - | - | - |
| `DANG_KY_GOI` | **R** | **R** | - | - | - | - | - | - |
| `CHECK_IN` | - | **C** | **R** | **R** | **R** | - | - | - |
| `HOA_DON` | - | - | - | - | - | **R** | **R** | **R** |
