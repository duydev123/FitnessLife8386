# Data Requirements — Quản lý hội viên — FitnessLife

- **Expected APIs:** `GET /api/v1/members, POST /api/v1/members, PATCH /api/v1/members/:id`
- **Related DB Tables / Functions:** `HOI_VIEN, HANG_HOI_VIEN, DANG_KY_GOI, CHECK_IN`

## Form Labels Observed
- `Họ và tên *`
- `Ngày sinh *`
- `Số điện thoại *`
- `CCCD *`
- `Họ và tên *`
- `Ngày sinh *`
- `Số điện thoại *`
- `CCCD *`

## Input Controls Observed
- `search` (placeholder: `Tìm theo mã hội viên, họ tên, SĐT hoặc CCCD...`, value: ``)
- `text` (placeholder: `Ví dụ: Nguyễn Văn An`, value: ``)
- `date` (placeholder: ``, value: ``)
- `tel` (placeholder: `09xxxxxxxx`, value: ``)
- `text` (placeholder: `12 chữ số căn cước công dân`, value: ``)
- `text` (placeholder: ``, value: ``)
- `date` (placeholder: ``, value: ``)
- `tel` (placeholder: ``, value: ``)
- `text` (placeholder: ``, value: ``)

## Dropdown / Filter Controls Observed
- Options: `Hạng: Tất cả`, `Silver`, `Gold`, `Platinum`
- Options: `Gói tập: Tất cả`, `Đang hiệu lực`, `Sắp hết hạn`, `Hết hạn`, `Chưa có gói tập`
- Options: `Đăng ký: Tất cả`, `Tháng 12/2026`, `Tháng 11/2026`, `Trước 11/2026`
