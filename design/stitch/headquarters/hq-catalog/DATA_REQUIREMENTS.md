# Data Requirements — Quản lý danh mục — FitnessLife

- **Expected APIs:** `GET/POST/PATCH /api/v1/branches, /memberships/packages, /inventory/products, /memberships/tiers`
- **Related DB Tables / Functions:** `CHI_NHANH (SucChua), GOI_DICH_VU, SAN_PHAM, HANG_HOI_VIEN`

## Form Labels Observed
- `Tìm kiếm chi nhánh`
- `Sắp xếp`
- `Tìm kiếm gói dịch vụ`
- `Loại dịch vụ`
- `Sắp xếp`
- `Tìm kiếm sản phẩm`
- `Sắp xếp`

## Input Controls Observed
- `text` (placeholder: `Nhập mã hoặc tên chi nhánh...`, value: ``)
- `text` (placeholder: `Nhập mã gói hoặc tên gói dịch vụ...`, value: ``)
- `text` (placeholder: `Nhập mã sản phẩm hoặc tên sản phẩm...`, value: ``)

## Dropdown / Filter Controls Observed
- Options: `Sắp xếp: Mã chi nhánh`, `Sắp xếp: Tên chi nhánh`, `Sắp xếp: Sức chứa giảm dần`
- Options: `Tất cả loại dịch vụ`, `Gym`, `Yoga`, `PT`, `Spa`
- Options: `Mã gói`, `Giá tăng dần`, `Giá giảm dần`
- Options: `Mã sản phẩm`, `Giá tăng dần`, `Giá giảm dần`
