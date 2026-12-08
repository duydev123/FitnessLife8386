# Data Requirements — Quản lý hóa đơn — FitnessLife

- **Implemented APIs:**
  - `GET /api/v1/invoices` — branch-scoped invoice list, including member and staff names.
  - `GET /api/v1/invoices/:id` — branch-scoped invoice detail and product/service line items.
  - `PATCH /api/v1/invoices/:id/cancel` — cancel with a required reason.
- **Database fields used:** `HOA_DON.HinhThucThanhToan`, `HOA_DON.KenhLap`, `HOA_DON.NgayHuy`, and `HOA_DON.LyDoHuy`.
- **Related DB Tables / Functions:** `HOA_DON (NgayHuy, LyDoHuy), CHI_TIET_SAN_PHAM, CHI_TIET_DICH_VU, HOI_VIEN`

## Form Labels Observed
- `Tìm kiếm hóa đơn`
- `Từ ngày`
- `Đến ngày`
- `Trạng thái`
- `Kênh lập`
- `Phương thức thanh toán`
- `Lý do hủy hóa đơn *`

## Input Controls Observed
- `search` (placeholder: `Mã hóa đơn, mã hội viên, tên hoặc SĐT...`, value: ``)
- `text` (placeholder: `DD/MM/YYYY`, value: `01/12/2026`)
- `text` (placeholder: `DD/MM/YYYY`, value: `07/12/2026`)

## Dropdown / Filter Controls Observed
- Options: `Tất cả trạng thái`, `Đã thanh toán`, `Chờ thanh toán`, `Đã hủy`
- Options: `Tất cả kênh`, `Tại quầy`, `Online`
- Options: `Tất cả phương thức`, `Chuyển khoản`, `Thẻ ngân hàng`, `Tiền mặt`, `Ví MoMo`
