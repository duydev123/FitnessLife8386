# Data Requirements — Cửa hàng — FitnessLife

- **Expected APIs:** `GET /api/v1/memberships/packages, GET /api/v1/inventory/products, POST /api/v1/invoices, POST /api/v1/invoices/:id/pay`
- **Related DB Tables / Functions:** `GOI_DICH_VU, SAN_PHAM, TON_KHO, HOA_DON, CHI_TIET_DICH_VU, CHI_TIET_SAN_PHAM, DANG_KY_GOI`

## Form Labels Observed
- `VNPay QR / Ví VNPay`
- `Thẻ ATM / Thẻ quốc tế`

## Input Controls Observed
- `search` (placeholder: `Tìm kiếm gói dịch vụ hoặc sản phẩm...`, value: ``)
- `radio` (placeholder: ``, value: `vnpay`)
- `radio` (placeholder: ``, value: `card`)

## Dropdown / Filter Controls Observed
- Options: `Sắp xếp: Mặc định`, `Giá: Thấp đến cao`, `Giá: Cao đến thấp`
