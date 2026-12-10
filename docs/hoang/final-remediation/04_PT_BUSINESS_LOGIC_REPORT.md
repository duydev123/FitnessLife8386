# 04 — PT Business Logic Report

- **`F-REV-06`**: `reschedulePtAppointment` trong [member-portal.repository.ts](file:///C:/FitnessLife/FitnessLife8386/server/src/modules/member-portal/member-portal.repository.ts#L1119-L1129) đã bỏ câu lệnh `UPDATE public.LICH_HEN_PT` trực tiếp và gọi chính thức `CALL public.sp_doi_lich_hen_pt($1, $2, $3, $4::date, $5::time, $6::time)` sau khi kiểm tra ownership và trạng thái `Đã đặt`.
- Đã kiểm chứng trên `fitnesslife_dev`: `has_function_privilege('app_runtime_user', 'public.sp_doi_lich_hen_pt(varchar, varchar, varchar, date, time, time)', 'EXECUTE')` = `true`.
- Bảo toàn đầy đủ các rule DB: kiểm tra gói PT, chi nhánh tạm ngưng, ca làm việc, trùng lịch PT/hội viên, không trừ thêm buổi khi dời lịch.

