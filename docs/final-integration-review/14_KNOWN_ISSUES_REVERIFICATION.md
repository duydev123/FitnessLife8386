# 14 — KNOWN ISSUES REVERIFICATION (PHASE 8)

Kiểm tra lại toàn bộ các lỗi/hạn chế đã ghi nhận trước đây trên commit mới nhất `4faa7c3`:

| Vấn đề đã ghi nhận | Trạng thái trên `4faa7c3` | Bằng chứng thực tế |
|---|---|---|
| HQ permission denied `42501` (`lich_su_cong_tac`) | **ĐÃ SỬA TRONG CODE, NHƯNG CHƯA CẤU HÌNH TRÊN DEV** | PR #14 đã chuyển HQ sang `hqPool` + `sp_hq_*` (`step12_hq_procedures.sql`), nhưng `fitnesslife_dev` chưa chạy `step12` (`42883`) và thiếu `hq_runtime_user` / `HQ_DATABASE_URL` (`hqPool` fallback `app_runtime_user` → `403`). |
| HQ test suite (`hq.test.ts`) từng bị cancelled (`0/5`) | **CÒN 3/5 FAIL** | Chạy `npm test` với `fitnesslife_dev`: **2/5 PASS** (RBAC & Payroll), **3/5 FAIL** (`Screen 1`: `500`, `Screen 2–3`: `403`). |
| HQ database role & quyền gọi SPs | **ĐÃ CHUẨN HÓA Ở SQL** | `step12_hq_procedures.sql` cấp `EXECUTE` riêng cho `fitnesslife_hq`; chỉ thiếu login user `hq_runtime_user` trong container/env dev. |
| Materialized view refresh permissions | **ĐÃ SỬA Ở SQL (`sp_hq_lam_moi_bao_cao_mv`)** | `hq.repository.ts:439` gọi `CALL public.sp_hq_lam_moi_bao_cao_mv()` thay vì `REFRESH MATERIALIZED VIEW` thô. |
| Duplicate React key `HV0001` trong `MemberCarePage` | **VẪN CÒN** | Tái hiện trực tiếp tại `/branch-manager/member-care`: `Encountered two children with the same key, HV0001`. |
| Checkout idempotency lưu trong RAM | **VẪN CÒN** | `member-portal.service.ts:8-11` (`checkoutIdempotencyCache` RAM 120s TTL, thiếu `paymentMode` ở nhánh idempotent). |
| Google OAuth & SMTP Email | **VẪN BLOCKED** | Thiếu `GOOGLE_CLIENT_ID` và `SMTP_HOST` thật (trả `503` / `emailServiceConfigured: false` trung thực). |
| Physical camera QR | **GIỚI HẠN PHẦN CỨNG** | Đã tích hợp decoder `jsqr`; quét camera thật phụ thuộc thiết bị phần cứng. |
| Chính sách xét lại hạng hội viên cũ (`131` hội viên) | **GIỮ NGUYÊN THEO QUYẾT ĐỊNH** | Đã xác minh trên `fitnesslife_dev` không hạ hạng hàng loạt khi migration; chỉ xét lại nếu phát sinh giao dịch mới/hủy hóa đơn. |
| Tính nhất quán giao diện giữa các module | **CÒN LỆCH NHẸ** | `tokens.css` lệch `DESIGN_SYSTEM.md`; `/front-desk/checkin` & `/branch-manager/staff` còn `ScaffoldPage`; HQ có `+ +`; Member Care & HQ Overview tràn ngang ở `320px`. |

