# Data Requirements — Quầy thanh toán — FitnessLife

- **Expected APIs:** `GET /api/v1/members, POST /api/v1/members, POST /api/v1/invoices, POST /api/v1/invoices/:id/pay`
- **Related DB Tables / Functions:** `HOA_DON, CHI_TIET_SAN_PHAM, CHI_TIET_DICH_VU, TON_KHO, HOI_VIEN, HANG_HOI_VIEN, GOI_DICH_VU, SAN_PHAM`

## Form Labels Observed
- `Họ và tên *`
- `Ngày sinh *`
- `Số điện thoại *`
- `CCCD *`
- `Tiền mặt`
- `Thẻ (POS ngân hàng)`
- `VNPay QR`

## Input Controls Observed
- `search` (placeholder: `Tìm tên hoặc mã mặt hàng...`, value: ``)
- `search` (placeholder: `Tìm mã HV, SĐT hoặc CCCD...`, value: ``)
- `text` (placeholder: `Nguyễn Văn An`, value: ``)
- `date` (placeholder: ``, value: ``)
- `tel` (placeholder: `09xxxxxxxx`, value: ``)
- `text` (placeholder: `12 chữ số`, value: ``)
- `radio` (placeholder: ``, value: `Tiền mặt`)
- `radio` (placeholder: ``, value: `Thẻ`)
- `radio` (placeholder: ``, value: `VNPay`)

## Dropdown / Filter Controls Observed
- (none)
