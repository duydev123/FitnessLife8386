# Data Requirements — Tổng quan chi nhánh — FitnessLife

- **Expected APIs:** `GET /api/v1/reports/revenue/monthly, GET /api/v1/checkin/occupancy/:branchId, GET /api/v1/checkin/today`
- **Related DB Tables / Functions:** `HOA_DON, CHECK_IN, CHECK_IN_ACTIVE, CHI_NHANH (SucChua), mv_doanh_thu_thang_chinhanh, mv_thong_ke_checkin_thang`

## Form Labels Observed
- (none)

## Input Controls Observed
- `date` (placeholder: ``, value: `2026-12-01`)
- `date` (placeholder: ``, value: `2026-12-07`)
- `search` (placeholder: `Tìm mã hoặc tên hội viên...`, value: ``)

## Dropdown / Filter Controls Observed
- Options: `Hôm nay (07/12)`, `06/12/2026`, `05/12/2026`
- Options: `Tất cả trạng thái`, `Đang tập`, `Hoàn tất`
