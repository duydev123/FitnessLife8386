# Data Requirements — Lịch dạy cá nhân — FitnessLife

- **Expected APIs:** `GET /api/v1/pt/appointments, PATCH /api/v1/pt/appointments/:id`
- **Related DB Tables / Functions:** `LICH_HEN_PT, HOI_VIEN, DANG_KY_GOI`

## Form Labels Observed
- `Lý do hủy (tùy chọn)`

## Input Controls Observed
- `search` (placeholder: `Tìm theo mã lịch hẹn, tên hoặc mã hội viên...`, value: ``)
- `text` (placeholder: `Ví dụ: Hội viên báo bận đột xuất`, value: ``)

## Dropdown / Filter Controls Observed
- Options: `Tất cả trạng thái`, `Sắp diễn ra`, `Đã hoàn thành`, `Đã hủy`
