# DATA VOLUME ESTIMATION & ACTUAL DATASET — FITNESSLIFE8386

> **Phân biệt số liệu:**
> - **Số liệu thực nghiệm (`COUNT(*)`):** Đo trực tiếp từ PostgreSQL 16.4 sau khi chạy `step4_seed_data.py` (seed = 42).
> - **Số liệu ước lượng tăng trưởng:** Dự phóng cho hệ thống 12 chi nhánh.

| Bảng nghiệp vụ | Mục tiêu tối thiểu | Số dòng thực nghiệm (`COUNT(*)`) | Dung lượng S0 (Table + Index) | Tăng trưởng / tháng (ước lượng) | Tăng trưởng / năm (ước lượng) | Read / Write |
|---|---:|---:|---:|---:|---:|---|
| `HOI_VIEN` | 70.000 | **75.000** | ~15 MB | +2.000 | +24.000 | 95% R / 5% W |
| `HOA_DON` | 70.000 | **80.000** | ~12 MB | +6.000 | +72.000 | 85% R / 15% W |
| `DANG_KY_GOI` | 70.000 | **75.000** | ~9 MB | +5.500 | +66.000 | 90% R / 10% W |
| `LICH_HEN_PT` | 70.000 | **75.000** | ~9 MB | +6.000 | +72.000 | 80% R / 20% W |
| `CHECK_IN` | 300.000–500.000 | **350.000** | **42,086 MB** (Tbl: 31,531 MB, Idx: 10,555 MB) | +35.000 | +420.000 | 70% R / 30% W |
| **Tổng toàn bộ 17 bảng** | - | **779.509** | **122,981 MB** (toàn DB S0) | - | - | - |

- Khoảng thời gian `CHECK_IN`: `2024-12-02` đến `2026-12-02` (25 tháng dương lịch).
- Khoảng thời gian `HOA_DON`: `2024-12-06` đến `2026-12-02` (`75.988` Đã thanh toán, `2.437` Đã hủy, `1.575` Chưa thanh toán).
- Giờ cao điểm `CHECK_IN`: 17h–19h (~64.000 lượt/giờ) so với ngoài giờ cao điểm (~13.000 lượt/giờ).
