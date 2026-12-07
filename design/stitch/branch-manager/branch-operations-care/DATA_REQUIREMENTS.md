# Data Requirements — Vận hành & chăm sóc hội viên — FitnessLife

- **Expected APIs:** `GET /api/v1/members/retention, GET /api/v1/branches/:id/services, GET /api/v1/reports/trainers`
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
