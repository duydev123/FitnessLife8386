# Kế hoạch Triển khai Phase 2.4.2 & Chuyển giao Tích hợp

Kế hoạch này mô tả thứ tự thực hiện sau khi đội ngũ phê duyệt `docs/audit/UI_DATABASE_DECISION_REGISTER.md` (hiện tại Phase 2.4.2 chỉ dừng ở bước kiểm toán và đề xuất).

## Giai đoạn 1 — Phê duyệt Quyết định Nghiệp vụ (Bắt buộc trước khi code)
1. Đội ngũ (Duỹ, Huy, Khánh, Hoàng) rà soát và chốt **8 quyết định** `UIDEC-01` đến `UIDEC-08` trong `UI_DATABASE_DECISION_REGISTER.md`.
2. Xác nhận phạm vi **Phase 2.4.1 (`AUTH_SCHEMA_PROPOSAL.md`)** để khóa thiết kế 4 bảng xác thực.

## Giai đoạn 2 — Triển khai Schema Phase 2.4.1 & Bổ sung Quyền HQ (`database/`)
1. **Duỹ:** Triển khai script migration `step8_auth_schema.sql` (`TAI_KHOAN`, `OAUTH_LIEN_KET`, `TOKEN_XAC_THUC`, `THIET_BI_KIOSK`) và cấp quyền tối thiểu cho `fitnesslife_app`.
2. **Duỹ / Khánh / Huy:** Bổ sung các Stored Procedure `SECURITY DEFINER` cho phân hệ HQ (`UIDEC-06`: CRUD `CHI_NHANH`, `GOI_DICH_VU`, `SAN_PHAM`, `HANG_HOI_VIEN`, `NHAN_VIEN`, và `sp_hq_dieu_chuyen_nhan_vien`), cùng các thay đổi cộng thêm nếu được duyệt (`DICH_VU_CHI_NHANH` theo `UIDEC-03`).
3. **Huy:** Cập nhật script kiểm thử & `step4_seed_data.py` nếu có bảng mới (và bảo đảm seed không vi phạm ràng buộc mới).
4. **Hoàng:** Kiểm tra chỉ mục cho truy vấn `NgayVaoLam` (`LICH_SU_CONG_TAC`), truy vấn mật độ theo giờ (`CHECK_IN`), và lịch `REFRESH MATERIALIZED VIEW CONCURRENTLY`.

## Giai đoạn 3 — Chuẩn hóa UI Stitch / Frontend (`client/`)
1. **Sửa form thiếu cột `NOT NULL` (`UI-07`):** Thêm `GioiTinh` vào `auth/login` (`state-complete-profile`), và thêm `GioiTinh`, `Email` vào `frontdesk-members` & `frontdesk-pos` (`quick-register-dialog`).
2. **Chuẩn hóa nhãn & enum (`UI-01`, `UI-02`, `UI-10`, `UI-13`):**
   - `branch-invoices`: đồng bộ phương thức thanh toán theo `UIDEC-01`.
   - `branch-inventory`: ánh xạ nhãn `Đang chuyển` / `Hoàn thành` theo `UIDEC-02`.
   - `trainer-shifts`: chuẩn hóa `ThuTrongTuan` sang `2..8` (`8` = Chủ Nhật).
   - `member-store` & `hq-catalog`: truyền `'PT 1-1'` ở API filter.
3. **Bổ sung trạng thái tải & lỗi mạng:** Thêm loading skeleton, error retry banner cho toàn bộ 20 màn hình khi chuyển sang gọi API thật.

## Giai đoạn 4 — Triển khai Backend API & Kiểm thử Tích hợp (`server/`)
1. Xây dựng tầng API theo `API_REQUIREMENTS_MATRIX.md`, kết nối PostgreSQL bằng role `fitnesslife_app` (`SEC-01`).
2. Kiểm thử tích hợp End-to-End cho các luồng trọng yếu: Auth + OAuth + Account Linking, Kiosk Check-in/out `<50 ms`, POS + Kho, Hủy hóa đơn, Đặt/Hoàn thành/Đánh giá PT, Chuyển kho liên chi nhánh, và Quản trị HQ.

