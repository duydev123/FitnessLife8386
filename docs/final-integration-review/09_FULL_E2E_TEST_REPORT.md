# 09 — FULL E2E TEST REPORT

Kiểm thử trực tiếp trên trình duyệt (`http://localhost:5173`, API `http://localhost:4000/api/v1`, DB `fitnesslife_dev`) across 5 vai trò + Kiosk:

| Flow | Vai trò / Tuyến đường | Kết quả | Chi tiết quan sát |
|---|---|---|---|
| **Member** | `/member`, `/member/memberships`, `/member/plans`, `/member/invoices`, `/member/pt-booking`, `/member/history` | **PASS** (1 console bug ở Logout) | Tất cả 6 màn hình tải `200`/`304`, hiển thị đúng hạng Platinum (15%), 19 gói, hóa đơn, slots PT; nhưng nhấn `Đăng xuất` gây `TypeError` `toLowerCase` |
| **Front Desk** | `/front-desk/members`, `/front-desk/pos`, `/front-desk/pt-appointments` | **PASS** | Tra cứu `HV0001`, modal đăng ký `Chưa xếp hạng`, POS catalog & lịch PT tải `200`/`304` |
| **Front Desk Placeholder** | `/front-desk/checkin` | **FAIL** | Hiển thị `Phase 1 Scaffold Placeholder: Manual Check-in / Check-out` |
| **Personal Trainer** | `/trainer`, `/trainer/schedule`, `/trainer/sessions` | **PARTIAL** | Lịch hẹn & đăng ký ca chạy tốt; `/trainer/sessions` có lỗi React duplicate key `0`, `1` |
| **Branch Manager** | `/branch-manager`, `/branch-manager/inventory` | **PASS** | Dashboard & Inventory (30 mặt hàng, 5 phiếu chuyển kho) tải `200`/`304` |
| **BM Invoices** | `/branch-manager/invoices` (Hủy `HD_H9WMJLFA23`) | **FAIL (404)** | `PATCH /api/v1/invoices/HD_H9WMJLFA23/cancel` → `404 Not Found` |
| **BM Member Care** | `/branch-manager/member-care` | **PARTIAL** | Tải `200`, nhưng console báo duplicate key `HV0001` |
| **BM Staff Placeholder** | `/branch-manager/staff` | **FAIL** | Hiển thị `Phase 1 Scaffold Placeholder: Branch Staff & Work History` |
| **Headquarters** | `/hq` (Overview + Refresh), `/hq/catalog` (Update `CN01`), `/hq/hr-transfers`, `/hq/payroll` | **FAIL** (`Refresh` 500, `Catalog` 403) | `/hq/hr-transfers` (64 nhân viên) & `/hq/payroll` (`916.550.000 đ`) **PASS**; click `Làm mới` trên `/hq` → `500` (`sp_hq_lam_moi_bao_cao_mv` chưa có trên `fitnesslife_dev`); lưu `CN01` trên `/hq/catalog` → `403` (`hqPool` fallback `app_runtime_user`); nút `+ +` |
| **Kiosk** | `/kiosk` (`HV0001`) | **PASS** | Trả `409 Conflict` đúng nghiệp vụ cho hội viên đang có phiên check-in mở |

