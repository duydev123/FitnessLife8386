# Database Procedure Contracts (Phase 2.3)

## 1. `sp_checkin` (`database/step7_branch_checkin.sql`)
- **Signature**: `(IN p_MaHoiVien, IN p_MaChiNhanh, IN p_CuaKiemSoat, IN p_ThietBi, IN p_ThoiGian, OUT p_Success, OUT p_MaCheckIn, OUT p_Code, OUT p_Message)`
- **Result Codes (`p_Code`)**: `CHECKIN_OK`, `MEMBER_NOT_FOUND`, `BRANCH_NOT_FOUND`, `BRANCH_INACTIVE`, `OUTSIDE_OPENING_HOURS`, `NO_ELIGIBLE_MEMBERSHIP`, `ALREADY_CHECKED_IN`, `BRANCH_FULL`.
- **Transaction / Locking**: Acquires `CHECKIN_HV:<MaHoiVien>` and `CHECKIN_CN:<MaChiNhanh>` advisory xact locks; inserts into `CHECK_IN` which atomically syncs `CHECK_IN_ACTIVE`.
- **API Integration**: `POST /api/v1/checkin` (Kiosk & Front Desk).

## 2. `sp_checkout` (`database/step7_branch_checkin.sql`)
- **Signature**: `(IN p_MaHoiVien, IN p_ThoiGianRa, OUT p_Success, OUT p_MaCheckIn, OUT p_Code, OUT p_Message)`
- **Result Codes (`p_Code`)**: `CHECKOUT_OK`, `NO_ACTIVE_SESSION`, `INVALID_CHECKOUT_TIME`.
- **Transaction / Locking**: Locks `CHECK_IN_ACTIVE` row `FOR UPDATE`, updates `CHECK_IN` using `(MaCheckIn, ThoiGianVao)` for partition pruning; trigger removes `CHECK_IN_ACTIVE` row.
- **API Integration**: `POST /api/v1/checkin/checkout`.

## 3. `sp_thanh_toan_hoa_don` (`database/step7_inventory_procedures.sql`)
- **Signature**: `(p_MaHoaDon, p_HinhThucThanhToan DEFAULT NULL)`
- **Errors**: Missing invoice, status != `'Chưa thanh toán'`, empty line items, missing/insufficient `TON_KHO`.
- **Transaction**: Locks `HOA_DON` `FOR UPDATE`, locks `TON_KHO` in `ORDER BY MaSanPham`, deducts stock, sets `app.via_invoice_proc='on'`, transitions `HOA_DON` to `'Đã thanh toán'` (triggers update `TongChiTieuNam`, `DiemTichLuy`, `MaHang`, `DANG_KY_GOI`).
- **API Integration**: `POST /api/v1/invoices/:id/pay`.

## 4. `sp_huy_hoa_don` (`database/step7_inventory_procedures.sql`)
- **Signature**: `(p_MaHoaDon, p_LyDoHuy, p_HoanTraKho DEFAULT FALSE)`
- **Errors**: Empty `LyDoHuy`, already `'Đã hủy'`, or linked PT package has consumed sessions (`SoBuoiConLai < SoBuoiPT`).
- **Transaction**: Restores `TON_KHO` only if `p_HoanTraKho = TRUE`, transitions `HOA_DON` to `'Đã hủy'` (triggers decrement spending/points and cancel `DANG_KY_GOI`).
- **API Integration**: `PATCH /api/v1/invoices/:id/cancel`.

## 5. Stock Transfer Procedures (`database/step7_inventory_procedures.sql`)
- `sp_tao_phieu_chuyen_kho(p_MaPhieu, p_MaChiNhanhXuat, p_MaChiNhanhNhap, p_MaNhanVien)` -> `'Chờ duyệt'`
- `sp_xuat_phieu_chuyen_kho(p_MaPhieu)` -> `'Chờ duyệt' -> 'Đang chuyển'` (deducts source `TON_KHO` in `ORDER BY MaSanPham`)
- `sp_nhan_phieu_chuyen_kho(p_MaPhieu)` -> `'Đang chuyển' -> 'Hoàn thành'` (credits destination `TON_KHO` via upsert)
- `sp_huy_phieu_chuyen_kho(p_MaPhieu, p_HangDaHoanVeKho DEFAULT FALSE)` -> `'Chờ duyệt' -> 'Hủy'` (no stock effect) or `'Đang chuyển' -> 'Hủy'` (requires `TRUE`, restores source `TON_KHO`).
- **API Integration**: `POST /api/v1/inventory/transfers`, `PATCH /api/v1/inventory/transfers/:id/{dispatch,receive,cancel}`.

