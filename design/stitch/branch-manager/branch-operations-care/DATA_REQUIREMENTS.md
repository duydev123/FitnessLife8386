# Data Requirements — Vận hành & chăm sóc hội viên — FitnessLife

- **Implemented APIs:**
  - `GET /api/v1/member-care/lists?expiringWithinDays=14&inactiveDays=30` — expiring and inactive member lists.
  - `GET /api/v1/member-care/services` — services available at the current branch.
  - `PATCH /api/v1/member-care/services/toggle` — update branch service availability.
  - `GET /api/v1/member-care/pt-performance?month=YYYY-MM` — trainer session, hours, and rating metrics.
- **Database migration:** Branch service availability requires `step9_ui_database_alignment.sql` (`DICH_VU_CHI_NHANH` and its status procedure). The screen does not run migrations automatically.
- **Related DB Tables / Functions:** `HOI_VIEN, DANG_KY_GOI, CHECK_IN, GOI_DICH_VU (missing TrangThai), LICH_HEN_PT, NHAN_VIEN`

## Form Labels Observed
- `Tìm kiếm hội viên`
- `Thời hạn sắp hết gói`
- `Thời gian chưa check-in`
- `Kỳ thống kê:`

## Input Controls Observed
- `search` (placeholder: `Nhập mã hội viên, họ tên hoặc số điện thoại...`, value: ``)

## Dropdown / Filter Controls Observed
- Options: `Trong 30 ngày tới`, `Trong 14 ngày tới`, `Trong 7 ngày tới`
- Options: `Trên 14 ngày`, `Trên 30 ngày`, `Trên 60 ngày`
- Options: `Tháng 12/2026`, `Tháng 11/2026`
