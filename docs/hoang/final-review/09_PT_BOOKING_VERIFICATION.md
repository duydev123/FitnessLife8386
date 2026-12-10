# 09 — PT Booking Verification Report

## Kiểm chứng nghiệp vụ Đặt lịch, Đổi lịch, Hủy lịch & Đánh giá PT
- **Frontend (`MemberPtBookingPage.tsx`)**:
  - Hiển thị danh sách chi nhánh (kèm trạng thái tạm ngưng nếu có), thẻ HLV (chỉ hiện tên, không lộ `maNhanVien`), lịch tháng, khung giờ trống và danh sách `Lịch hẹn của tôi` (11 lịch hẹn thực tế).
- **Backend & Stored Procedures**:
  - `POST /api/v1/member-portal/pt/appointments` gọi `CALL public.sp_dat_lich_hen_pt(...)` (`member-portal.repository.ts:997`) và kiểm tra ownership của `MaDangKy` (`991`).
  - `PATCH /api/v1/member-portal/pt/appointments/:appointmentId/cancel` kiểm tra ownership (`1060`).
  - `POST /api/v1/member-portal/reviews` kiểm tra ownership và trạng thái đã hoàn thành (`1307`).
  - **Điểm cần lưu ý (`F-REV-06` MEDIUM)**: `reschedulePtAppointment` (`member-portal.repository.ts:1035-1049`) thực hiện `UPDATE public.LICH_HEN_PT` trực tiếp thay vì gọi `CALL public.sp_doi_lich_hen_pt(...)` như module `pt.repository.ts:404`. Tuy trigger DB vẫn bảo vệ một phần, nên thống nhất gọi `sp_doi_lich_hen_pt` để đảm bảo đồng bộ business rules.

