# Data Requirements — Kho hàng & chuyển kho — FitnessLife

- **Expected APIs:** `GET /api/v1/inventory/stock/:branchId, GET /api/v1/inventory/transfers, POST /api/v1/inventory/transfers, PATCH /api/v1/inventory/transfers/:id/*`
- **Related DB Tables / Functions:** `TON_KHO, SAN_PHAM, PHIEU_CHUYEN_KHO, CHI_TIET_PHIEU_CHUYEN_KHO, CHI_NHANH`

## Form Labels Observed
- `Tìm kiếm sản phẩm`
- `Trạng thái tồn kho`
- `Sắp xếp theo`
- `Tìm mã phiếu`
- `Luồng chuyển`
- `Từ ngày`
- `Đến ngày`
- `Trạng thái`
- `Chi nhánh liên quan`
- `Chi nhánh xuất`
- `Chi nhánh nhập *`
- `Ngày lập`
- `Người lập`
- `Ghi chú`
- `Tìm kiếm sản phẩm`
- `Chọn sản phẩm chuyển`

## Input Controls Observed
- `search` (placeholder: `Nhập mã sản phẩm hoặc tên sản phẩm...`, value: ``)
- `search` (placeholder: `VD: PCK-2026-1207-012`, value: ``)
- `text` (placeholder: `DD/MM/YYYY`, value: `01/12/2026`)
- `text` (placeholder: `DD/MM/YYYY`, value: `07/12/2026`)
- `text` (placeholder: ``, value: `FitnessLife Quận 1 — Nguyễn Huệ`)
- `text` (placeholder: ``, value: `07/12/2026 10:15`)
- `text` (placeholder: ``, value: `Nguyễn Thanh Bình`)
- `search` (placeholder: `Tìm theo mã hoặc tên sản phẩm...`, value: ``)

## Dropdown / Filter Controls Observed
- Options: `Tất cả trạng thái`, `Còn hàng`, `Sắp hết hàng`, `Hết hàng`
- Options: `Mặc định`, `Tên sản phẩm (A–Z)`, `Tên sản phẩm (Z–A)`, `Số lượng tồn (Thấp → Cao)`, `Số lượng tồn (Cao → Thấp)`
- Options: `Tất cả`, `Chuyển đi`, `Nhận về`
- Options: `Tất cả trạng thái`, `Chờ duyệt`, `Đã duyệt`, `Hoàn tất`, `Đã hủy`
- Options: `Tất cả chi nhánh`, `Quận 3 — Võ Văn Tần`, `Quận 7 — Phú Mỹ Hưng`, `Bình Thạnh — Landmark`, `Thủ Đức — Thảo Điền`
- Options: `Chọn chi nhánh nhận...`, `FitnessLife Quận 3 — Võ Văn Tần`, `FitnessLife Quận 7 — Phú Mỹ Hưng`, `FitnessLife Bình Thạnh — Landmark`, `FitnessLife Thủ Đức — Thảo Điền`
- Options: 
