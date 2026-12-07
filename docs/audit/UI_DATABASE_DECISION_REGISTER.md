# Sổ đăng ký Quyết định Giao diện – Cơ sở dữ liệu (Cập nhật Phase 2.4)

| Mã quyết định | Quyết định đã được người dùng xác nhận | Trạng thái triển khai Phase 2.4 | Phê duyệt đội ngũ |
|---|---|---|---|
| **DEC-07** | Triển khai schema xác thực độc lập (`TAI_KHOAN`, `OAUTH_LIEN_KET`, `TOKEN_XAC_THUC`, `PHIEN_DANG_NHAP`, `THIET_BI_KIOSK`) | **ĐÃ TRIỂN KHAI** (`database/step8_auth_schema.sql`) | Chờ Duỹ + Hoàng review |
| **UIDEC-01** | **Giữ nguyên 3 phương thức thanh toán** (`Tiền mặt`, `VNPay`, `Thẻ`), chỉnh UI thay vì sửa DB *(Thay thế đề xuất MoMo/Chuyển khoản trước đó — **SUPERSEDED**)* | **ĐÃ BẢO TOÀN & ĐẶC TẢ UI** (`UI_CORRECTION_SPEC.md`) | Chờ Huy review |
| **UIDEC-02** | Giữ nguyên trạng thái `PHIEU_CHUYEN_KHO` (`Chờ duyệt`, `Đang chuyển`, `Hoàn thành`, `Hủy`), chỉnh nhãn UI | **ĐÃ BẢO TOÀN & ĐẶC TẢ UI** (`UI_CORRECTION_SPEC.md`) | Chờ Huy + Hoàng review |
| **UIDEC-03** | Tạo bảng liên kết `DICH_VU_CHI_NHANH` theo dõi bật/tạm ngừng gói theo chi nhánh | **ĐÃ TRIỂN KHAI** (`database/step9_ui_database_alignment.sql`) | Chờ Duỹ + Khánh + Hoàng review (kèm làm rõ ngữ nghĩa `UNRESOLVED_BUSINESS_DECISIONS.md`) |
| **UIDEC-04** | Chính sách tích điểm chỉ đọc (`100.000 VNĐ = 1 điểm`), không thêm hệ số động | **ĐÃ BẢO TOÀN & ĐẶC TẢ UI** | Chờ Huy review |
| **UIDEC-05** | Giữ `HOI_VIEN.GioiTinh` & `Email` `NOT NULL`, bổ sung vào đặc tả 3 form UI | **ĐÃ BẢO TOÀN & ĐẶC TẢ UI** (`UI_CORRECTION_SPEC.md`) | Chờ Duỹ + Huy review |
| **UIDEC-06** | Tạo role DB riêng `fitnesslife_hq` và 10 Stored Procedure `SECURITY DEFINER` cho HQ | **ĐÃ TRIỂN KHAI** (`database/step9_ui_database_alignment.sql`) | Chờ Khánh + Duỹ + Hoàng review |
| **UIDEC-07** | Tính lương & hoa hồng PT động từ `NHAN_VIEN.MucLuongCoBan` + `fn_tinh_hoa_hong_pt_thang()` | **ĐÃ BẢO TOÀN & KIỂM THỬ** | Chờ Khánh review |
| **UIDEC-08** | Front Desk và Kiosk dùng chung API `/api/checkin` & `/api/checkin/checkout` gọi `sp_checkin`/`sp_checkout` | **ĐÃ ĐẶC TẢ API & UI** (`API_REQUIREMENTS_MATRIX.md`) | Chờ Hoàng + Duỹ review |
