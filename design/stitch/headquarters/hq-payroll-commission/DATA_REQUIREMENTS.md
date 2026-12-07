# Data Requirements — Lương & hoa hồng PT — FitnessLife

- **Expected APIs:** `GET /api/v1/reports/payroll, POST /api/v1/reports/payroll/reconcile`
- **Related DB Tables / Functions:** `NHAN_VIEN (MucLuongCoBan), LICH_SU_CONG_TAC, LICH_HEN_PT, fn_tinh_hoa_hong_pt_thang, sp_bao_cao_luong_thang`

## Form Labels Observed
- `Chi nhánh:`
- `Tìm kiếm nhân viên`
- `Chi nhánh hiện tại`
- `Chức vụ`
- `Huấn luyện viên`
- `Chi nhánh phân bổ`
- `Khoảng thời gian`
- `Trạng thái đối chiếu`

## Input Controls Observed
- `text` (placeholder: `Nhập mã nhân viên hoặc họ tên...`, value: ``)
- `text` (placeholder: `Tên hoặc mã HLV...`, value: ``)

## Dropdown / Filter Controls Observed
- Options: `Tất cả chi nhánh`, `Quận 1 — Nguyễn Huệ`, `Quận 3 — Võ Văn Tần`, `Quận 7 — Phú Mỹ Hưng`, `Thủ Đức — Thảo Điền`, `Bình Thạnh — Landmark`, `Phú Nhuận — Phan Xích Long`, `Tân Bình — Cộng Hòa`
- Options: `Tất cả chi nhánh`, `Quận 1 — Nguyễn Huệ`, `Quận 3 — Võ Văn Tần`, `Quận 7 — Phú Mỹ Hưng`, `Thủ Đức — Thảo Điền`, `Bình Thạnh — Landmark`, `Phú Nhuận — Phan Xích Long`, `Tân Bình — Cộng Hòa`
- Options: `Tất cả chức vụ`, `Huấn luyện viên`, `Lễ tân / NVBH`, `Quản lý chi nhánh`
- Options: `Tất cả chi nhánh`, `Quận 1 — Nguyễn Huệ`, `Quận 3 — Võ Văn Tần`, `Quận 7 — Phú Mỹ Hưng`, `Thủ Đức — Thảo Điền`
- Options: `Cả tháng 11/2026`, `01/11/2026 – 15/11/2026`, `16/11/2026 – 30/11/2026`
- Options: `Tất cả trạng thái`, `Đã đối chiếu`, `Không tính hoa hồng (Hủy / Chưa hoàn thành)`
