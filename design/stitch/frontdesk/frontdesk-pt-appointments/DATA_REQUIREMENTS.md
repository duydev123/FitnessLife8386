# Data Requirements — Quản lý lịch hẹn PT — FitnessLife

- **Expected APIs:** `GET /api/v1/pt/appointments, POST /api/v1/pt/appointments, PATCH /api/v1/pt/appointments/:id`
- **Related DB Tables / Functions:** `LICH_HEN_PT, LICH_LAM_VIEC_PT, NHAN_VIEN, HOI_VIEN, DANG_KY_GOI`

## Form Labels Observed
- `Chọn ngày`
- `Lọc theo huấn luyện viên`
- `Lọc theo trạng thái`
- `Tìm kiếm lịch hẹn`
- `Huấn luyện viên`
- `Trạng thái`
- `Khoảng thời gian`
- `1. Tìm hội viên (Mã HV, SĐT hoặc CCCD)`
- `2. Huấn luyện viên tại chi nhánh`
- `3. Ngày tập`

## Input Controls Observed
- `date` (placeholder: ``, value: `2026-12-07`)
- `search` (placeholder: `Mã lịch hẹn, tên hội viên hoặc HLV...`, value: ``)
- `search` (placeholder: `Ví dụ: FL-8386-0492, 0908123456 hoặc 079196004821...`, value: ``)
- `date` (placeholder: ``, value: `2026-12-07`)

## Dropdown / Filter Controls Observed
- Options: `Tất cả huấn luyện viên`, `Phạm Đức Anh`, `Trần Minh Tuấn`, `Lê Thảo Vy`
- Options: `Tất cả trạng thái`, `Sắp diễn ra`, `Đã hoàn thành`, `Đã hủy`
- Options: `Tất cả HLV`, `Phạm Đức Anh`, `Trần Minh Tuấn`, `Lê Thảo Vy`
- Options: `Tất cả trạng thái`, `Sắp diễn ra`, `Đã hoàn thành`, `Đã hủy`
- Options: `Tuần này (07/12 – 13/12/2026)`, `Hôm nay (07/12/2026)`, `Tất cả lịch hẹn`
- Options: `Chọn huấn luyện viên...`, `Phạm Đức Anh — Tăng cơ & Sức mạnh`, `Trần Minh Tuấn — Giảm mỡ & Functional`, `Lê Thảo Vy — Yoga & Phục hồi`
