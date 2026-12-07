# Data Requirements — Nhân sự & điều chuyển — FitnessLife

- **Expected APIs:** `GET /api/v1/staff, POST /api/v1/staff, POST /api/v1/staff/:id/transfer`
- **Related DB Tables / Functions:** `NHAN_VIEN, LICH_SU_CONG_TAC, CHI_NHANH`

## Form Labels Observed
- `Tìm kiếm nhân viên`
- `Chi nhánh`
- `Chức vụ`
- `Nhân viên`
- `Chi nhánh`
- `Từ ngày`
- `Đến ngày`
- `Nhân viên điều chuyển`
- `Chi nhánh chuyển đến`
- `Ngày hiệu lực điều chuyển`

## Input Controls Observed
- `text` (placeholder: `Mã NV, họ tên, số điện thoại hoặc CCCD...`, value: ``)
- `text` (placeholder: `Nhập mã NV hoặc họ tên...`, value: ``)
- `date` (placeholder: ``, value: ``)
- `date` (placeholder: ``, value: ``)
- `date` (placeholder: ``, value: `2026-12-08`)

## Dropdown / Filter Controls Observed
- Options: `Tất cả chi nhánh`, `Quận 1 — Nguyễn Huệ`, `Quận 3 — Võ Văn Tần`, `Quận 7 — Phú Mỹ Hưng`, `Thủ Đức — Thảo Điền`, `Bình Thạnh — Landmark`, `Phú Nhuận — Phan Xích Long`, `Tân Bình — Cộng Hòa`
- Options: `Tất cả chức vụ`, `Huấn luyện viên`, `Lễ tân / NVBH`, `Quản lý chi nhánh`
- Options: `Tất cả chi nhánh`, `Quận 1 — Nguyễn Huệ`, `Quận 3 — Võ Văn Tần`, `Quận 7 — Phú Mỹ Hưng`, `Thủ Đức — Thảo Điền`, `Bình Thạnh — Landmark`, `Phú Nhuận — Phan Xích Long`, `Tân Bình — Cộng Hòa`
- Options: 
- Options: 
