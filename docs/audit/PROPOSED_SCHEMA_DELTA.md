# Đề xuất Thay đổi Schema Cộng thêm (Phase 2.4.2 — Chỉ đề xuất, chưa thực thi)

> **Lưu ý:** Toàn bộ nội dung dưới đây là **đề xuất (PROPOSAL ONLY)** dựa trên kết quả kiểm toán 20 màn hình Stitch. Không có thay đổi nào được áp dụng vào `database/` khi chưa có phê duyệt từ đội ngũ theo `UI_DATABASE_DECISION_REGISTER.md`.

## 1. Bắt buộc cho Phase 2.4.1 (`DEC-07` — Đã phê duyệt phạm vi)
Triển khai theo `docs/AUTH_SCHEMA_PROPOSAL.md` (không sửa cấu trúc cốt lõi của `HOI_VIEN` và `NHAN_VIEN`):
- `TAI_KHOAN` (`MaTaiKhoan`, `Email`, `PasswordHash`, `VaiTro`, `MaHoiVien`, `MaNhanVien`, `EmailDaXacThuc`, `TrangThai`, `NgayTao`, `LanDangNhapCuoi`, `CK_TK_LienKet`)
- `OAUTH_LIEN_KET` (`MaLienKet`, `MaTaiKhoan`, `NhaCungCap`, `ProviderUserId`, `Email`, `NgayLienKet`)
- `TOKEN_XAC_THUC` (`MaToken`, `MaTaiKhoan`, `LoaiToken`, `TokenHash`, `HetHanLuc`, `DaSuDungLuc`)
- `THIET_BI_KIOSK` (`MaThietBi`, `MaChiNhanh`, `TenThietBi`, `CuaKiemSoat`, `DeviceSecretHash`, `TrangThai`, `HoatDongCuoi`)

## 2. Bắt buộc nếu triển khai phân hệ HQ trên role `fitnesslife_app` (`UI-08` / `UIDEC-06`)
Trong `database/step7_security_hardening.sql`, `fitnesslife_app` chỉ có quyền `SELECT` trên 6 bảng danh mục & nhân sự (`CHI_NHANH`, `GOI_DICH_VU`, `SAN_PHAM`, `HANG_HOI_VIEN`, `NHAN_VIEN`, `LICH_SU_CONG_TAC`). Đề xuất bổ sung các Stored Procedure `SECURITY DEFINER SET search_path = public, pg_temp` và cấp `EXECUTE` cho `fitnesslife_app`:
- `sp_hq_luu_chi_nhanh(...)` (INSERT/UPDATE `CHI_NHANH` kèm kiểm tra `SucChua > 0`, `GioDongCua > GioMoCua`)
- `sp_hq_luu_goi_dich_vu(...)` (INSERT/UPDATE `GOI_DICH_VU`)
- `sp_hq_luu_san_pham(...)` (INSERT/UPDATE `SAN_PHAM`)
- `sp_hq_cap_nhat_hang_hoi_vien(...)` (UPDATE `DieuKienChiTieu`, `TyLeChietKhau` trên `HANG_HOI_VIEN`)
- `sp_hq_luu_nhan_vien(...)` (INSERT/UPDATE `NHAN_VIEN` + tạo `LICH_SU_CONG_TAC` ban đầu trong cùng transaction)
- `sp_hq_dieu_chuyen_nhan_vien(p_MaNhanVien, p_MaChiNhanhMoi, p_ChucVuMoi, p_NgayBatDau)` (đóng bản ghi `LICH_SU_CONG_TAC` hiện tại, mở bản ghi mới, đồng bộ `NHAN_VIEN.MaChiNhanh` & `NHAN_VIEN.LoaiNhanVien` nguyên tử)

## 3. Mở rộng có điều kiện (Chờ phê duyệt theo `UI_DATABASE_DECISION_REGISTER.md`)

| Mã quyết định | Đối tượng đề xuất | Thay đổi SQL dự kiến | Điều kiện áp dụng |
|---|---|---|---|
| `UIDEC-03` (`UI-03`) | Bảng mới `DICH_VU_CHI_NHANH` | `(MaChiNhanh VARCHAR(10), MaGoi VARCHAR(15), TrangThai VARCHAR(20) DEFAULT 'Đang hoạt động' CHECK (TrangThai IN ('Đang hoạt động', 'Tạm ngừng')), NgayCapNhat TIMESTAMP DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (MaChiNhanh, MaGoi))` | Chỉ tạo nếu đội ngũ giữ tab `Trạng thái dịch vụ` ở `branch-operations-care`. |
| `UIDEC-01` (`UI-01`) | `HOA_DON.HinhThucThanhToan` | Mở rộng `CHECK` thêm `'Chuyển khoản'`, `'Ví MoMo'` | Chỉ sửa nếu đội ngũ chọn Phương án B thay vì chuẩn hóa UI. |
| `UIDEC-04` (`UI-05`) | `HANG_HOI_VIEN.HeSoTichDiem` | `NUMERIC(4,2) NOT NULL DEFAULT 1.0 CHECK (HeSoTichDiem > 0)` | Chỉ thêm nếu đội ngũ chọn Phương án B (tích điểm nhân hệ số theo hạng). |
| `UI-10` | `LICH_LAM_VIEC_PT` | Trigger hoặc `EXCLUDE USING gist` chống trùng ca trong cùng `MaNhanVien`, `ThuTrongTuan` (với `TrangThai = 'Đang áp dụng'`) | Khuyến nghị bổ sung ở tầng DB hoặc kiểm tra chặt ở Backend khi `POST /pt/shifts`. |

## 4. Các hạng mục KHÔNG thay đổi schema (Ưu tiên giải pháp dẫn xuất / UI / Backend)
- `UI-04` (`Ngày vào làm`): Không thêm cột trên `NHAN_VIEN`; dùng truy vấn `MIN(LICH_SU_CONG_TAC.NgayBatDau)`.
- `UI-02` (`Đã duyệt` / `Hoàn tất`): Không đổi `CHECK` trên `PHIEU_CHUYEN_KHO`; chuẩn hóa nhãn ở UI.
- `UI-09` (`Ngưỡng cảnh báo cấu hình`): Không thêm cột trên `TON_KHO`; dùng cấu hình hằng số Backend (`LOW_STOCK_THRESHOLD = 10`).
- `UI-07` (`GioiTinh`, `Email`): Giữ nguyên `NOT NULL` trên `HOI_VIEN`; bổ sung ô nhập liệu trên UI.

