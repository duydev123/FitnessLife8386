# DEPENDENCY CHANGES — TỔNG HỢP DEPENDENCY TẠM

Chi tiết đầy đủ xem tại [DEPENDENCY_REGISTRY.md](file:///C:/FitnessLife/FitnessLife8386/database/hoang_dependencies/DEPENDENCY_REGISTRY.md).

Tóm tắt:
1. **Huy (`d8287fb`):** Dùng `git show origin/feat/huy-physical-db:...` để nạp `step3_hoadon_hang.sql` và `step4_seed_data.py` vào DB thực nghiệm `fitnesslife_hoang_s0` mà không merge nhánh Huy vào nhánh Hoàng.
2. **Nhóm / Check-in (DEP-03):** Tạo `01_checkin_procedure.sql` (`fn_hoang_thuc_hien_checkin`) để đo Q02 và Load Test.
3. **Duỹ / Nhóm (DEP-04):** Tạo bảng tham chiếu giả lập `HOANG_TEMP_SUC_CHUA_CHI_NHANH` (200 người/chi nhánh) trong `04_branch_capacity_ref.sql` do `CHI_NHANH` chưa có cột `SucChua`.
4. **Khánh:** Không tạo dependency tạm cho Hoa hồng PT hay Overbooking PT (nằm ngoài phạm vi Bước 5–6).
