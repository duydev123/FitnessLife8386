# Data Requirements — Quản lý hóa đơn — FitnessLife

- **Expected APIs:** `GET /api/v1/invoices, GET /api/v1/invoices/:id, PATCH /api/v1/invoices/:id/cancel`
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
