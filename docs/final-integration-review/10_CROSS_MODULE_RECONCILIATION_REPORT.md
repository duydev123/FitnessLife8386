# 10 — CROSS-MODULE RECONCILIATION REPORT

Đối chiếu tính nhất quán nghiệp vụ liên module giữa Member Portal, Front Desk/POS, Branch Manager, Headquarters, Kiosk và PostgreSQL:

| Luồng liên module | Trạng thái | Kết quả đối chiếu |
|---|---|---|
| **Member Store / POS → Hóa đơn → Gói tập → Điểm → Hạng → Tổng quan & HQ** | **PASS** | Thanh toán thành công qua `sp_thanh_toan_hoa_don` đồng bộ đồng thời `HOA_DON` (`Đã thanh toán`), `DANG_KY_GOI` (`Đang hiệu lực`), `HOI_VIEN` (`TongChiTieuNam`, `DiemTichLuy`, `MaHang`), `TON_KHO`, hiển thị khớp trên Member Portal, Front Desk, Branch Manager Dashboard và HQ Payroll/Overview |
| **Hủy hóa đơn từ Branch Manager (`BranchInvoicesPage`) → Điểm, Hạng, Gói tập, Tồn kho** | **FAIL** (`F-INT-01`, `F-INT-02`) | UI gọi `PATCH` (404) thay vì `POST`; ngay cả khi gọi `POST`, `invoicesController` gọi `invoicesService.cancelInvoice` (bỏ qua `sp_huy_hoa_don`), nên trong DB không thu hồi `TongChiTieuNam`, `DiemTichLuy`, `MaHang` và không hủy `DANG_KY_GOI` |
| **Chuyển kho từ Branch Manager (`BranchInventoryPage`) → Xuất/Nhận kho 2 bước** | **FAIL** (`F-INT-03`) | `inventoryController` gọi `inventoryService` (DML thô) bỏ qua `sp_tao/xuat/nhan/huy_phieu_chuyen_kho`, và chặn `HEADQUARTERS` khi thiếu `branchId` |
| **Kiosk Check-in/Check-out → Branch Occupancy & Member History** | **PASS** | `sp_checkin` / `sp_checkout` cập nhật đồng bộ `CHECK_IN`, `CHECK_IN_ACTIVE`, `CHECK_IN_GLOBAL_ID`, phản ánh ngay trên Kiosk, Branch Dashboard và Member History |
| **PT Booking / Reschedule / Complete → Số buổi PT & Hoa hồng HQ** | **PASS (Member/Trainer)** / **IDOR ở `pt.routes.ts` (`F-INT-04`)** | Member Portal (`sp_dat/doi_lich_hen_pt`) và HQ dynamic commission (`fn_tinh_hoa_hong_pt_thang`) đồng bộ đúng; nhưng `POST /pt/appointments` cho phép `MEMBER` truyền `memberId` khác |
| **HQ MV Refresh & Catalog CRUD → Báo cáo toàn hệ thống** | **FAIL trên `fitnesslife_dev` (`F-INT-07`)** | Thiếu `step12_hq_procedures.sql` trên `fitnesslife_dev` và thiếu `hq_runtime_user` / `HQ_DATABASE_URL` nên `/reports/hq/overview/refresh` trả `500` và `/hq/catalog` trả `403` |

