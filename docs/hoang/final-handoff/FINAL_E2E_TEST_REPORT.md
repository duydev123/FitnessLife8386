# FINAL E2E TEST REPORT — HOÀNG MODULE

- **Môi trường kiểm thử thực tế**:
  - Frontend: `http://localhost:5173`
  - Backend: `http://localhost:4000`
  - Database: `fitnesslife_dev` (PostgreSQL 16.16 trên `127.0.0.1:5434`)
- **Tài khoản kiểm thử**: `member@example.com`, `frontdesk@example.com`, `trainer@example.com`, `manager@example.com` (và Kiosk `/kiosk`).

## 1. Full Member Journey (Trình duyệt thực tế)

| Bước | Luồng kiểm thử | Kết quả | Bằng chứng quan sát |
|---|---|---|---|
| 1 | Đăng nhập `member@example.com` → `/member` | **PASS** | Hiển thị `18 đang hiệu lực`, tối đa 3 thẻ gói tập và nút `Xem tất cả gói tập` (`member_overview_final.png`) |
| 2 | Cửa hàng (`/member/plans`) → Thêm `Gói PT 1-1 Trải Nghiệm (6 buổi)` → Giỏ hàng → Checkout | **PASS** | Chọn chi nhánh, tạo hóa đơn chờ thanh toán |
| 3 | Mock Payment Gateway → Thanh toán thành công → Chi tiết hóa đơn | **PASS** | Mã hóa đơn `HD_HEA5O4B982` thanh toán thành công |
| 4 | Danh sách hóa đơn (`/member/invoices`) | **PASS** | Hiển thị hóa đơn mới, bộ lọc & phân trang hoạt động (`member_invoices_final.png`) |
| 5 | Quản lý gói tập (`/member/memberships`) | **PASS** | Tổng gói hiệu lực tăng lên `19`, sắp xếp `Ngày mua mới nhất`, phân trang `6` gói/trang (`Trang 1 / 5` → `Trang 2 / 5`) (`member_memberships_final.png`) |
| 6 | Đặt lịch PT (`/member/pt-booking`) | **PASS** | Đặt mới `LH_HEBZ0R286B` và `LH_HEKN7HEF96` (`member_pt_booking_final.png`) |
| 7 | Đổi lịch PT (`sp_doi_lich_hen_pt`) | **PASS** | `LH_HEKN7HEF96` từ `18/12/2026 · 14:00 – 15:00` đổi sang `18/12/2026 · 15:00 – 16:00`; slot cũ bị disable đúng nghiệp vụ; banner `Đã đổi lịch hẹn LH_HEKN7HEF96 sang 18/12/2026 (15:00 – 16:00)` (`pt_reschedule_modal.png`, `pt_reschedule_updated.png`) |
| 8 | Hủy lịch PT (`sp_huy_lich_hen_pt`) | **PASS** | `LH_HEBZ0R286B` và `LH_HEKN7HEF96` chuyển trạng thái `Đã hủy` |
| 9 | Lịch sử & Đánh giá (`/member/history`) | **PASS** | 4 tabs hiển thị dữ liệu thật (`member_history_final.png`) |

## 2. Negative, Security & Cross-Module Smoke Tests

| Hạng mục | Kịch bản | Kết quả |
|---|---|---|
| Negative Invoice | Truy cập `/member/invoices/HD_DOES_NOT_EXIST_999` | **PASS** — Hiển thị ErrorState (HTTP 400) |
| RBAC Isolation | Member truy cập `/branch-manager` | **PASS** — Chuyển hướng `/unauthorized` (403) |
| Kiosk Flow | `/kiosk` hiển thị giờ mở cửa động `00:00 – 23:59`, nhập `HV0001` đang check-in | **PASS** — Trả conflict `409` đúng nghiệp vụ |
| Cross-Module Smoke Test | Đăng nhập `frontdesk@example.com`, `trainer@example.com`, `manager@example.com` | **PASS** — Các portal khác tải bình thường, không regression |

## 3. Kiểm tra toàn vẹn PostgreSQL (`fitnesslife_dev`, read-only)

- `hoa_don`: `533`, `chi_tiet_dich_vu`: `287`, `chi_tiet_san_pham`: `250`, `check_in`: `5008`, `tai_khoan`: `18`, `dang_ky_goi`: `289`, `lich_hen_pt`: `207` (`Đã hoàn thành`: 141, `Đã đặt`: 43, `Hủy`: 23).
- `bad_hd_amounts = 0`, `orphan_ctdv = 0`, `orphan_ctsp = 0`, `hd_without_details = 0`, `bad_ctdv = 0`, `bad_ctsp = 0`, `hd_sum_mismatch = 0`, `dang_ky_goi.sobuoiconlai < 0` = `0`, `lich_hen_pt` orphan `madangky` = `0`.
- `app_runtime_user` và `auth_runtime_user`: `rolsuper=false`, `rolcreaterole=false`, `rolcreatedb=false`, `rolbypassrls=false`.

