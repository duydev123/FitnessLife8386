# PROPOSED PULL REQUEST — HOÀNG MODULE

## Title
`feat(hoang): complete auth, kiosk QR, member portal (memberships, store/payment, invoices, PT reschedule) & security hardening`

## Base & Compare
- **Base**: `main` (đã đồng bộ tới `1556beb`)
- **Compare**: `feat/hoang-module`

## Summary
- **Trang chung & Authentication**:
  - Hoàn thiện Đăng nhập, Đăng ký hội viên, Xác thực email, Quên/Đặt lại mật khẩu, Hoàn thiện hồ sơ (`/complete-profile`), Refresh token, Đăng xuất & thu hồi phiên (`PHIEN_DANG_NHAP`).
  - Phân quyền RBAC cho 5 vai trò + Kiosk, Việt hóa trang 403/404, bổ sung `authRateLimiters` (HTTP 429) và chặn localhost CORS ở production.
- **Kiosk**:
  - Đăng nhập thiết bị (`THIET_BI_KIOSK`), nhập mã hội viên, giải mã QR (`jsqr`), Check-in/Check-out (`sp_checkin` / `sp_checkout`), hiển thị giờ mở cửa chi nhánh động từ PostgreSQL và tự động reset màn hình.
- **Member Portal**:
  - **Tổng quan (`/member`)**: Hiển thị tối đa 3 gói tập ưu tiên sắp hết hạn, tổng số gói đang hiệu lực, nút `Xem tất cả gói tập` (ẩn khi `<= 3`).
  - **Quản lý gói tập (`/member/memberships`)**: Phân trang 6 gói/trang, tìm kiếm, lọc trạng thái/loại gói, sắp xếp, phân biệt đúng gói Gym/Yoga (ẩn số buổi PT) và gói PT (còn lại / đã đặt / có thể đặt).
  - **Cửa hàng, Giỏ hàng, Checkout & Hóa đơn**: Luồng trọn vẹn `/member/plans` → Giỏ hàng → Checkout (`VNPay`/`Thẻ`) → Cổng thanh toán giả lập (`TEST MODE`) → Kết quả → Chi tiết hóa đơn → Danh sách hóa đơn (`/member/invoices`). Bảo vệ external webhook bằng HMAC-SHA256.
  - **Đặt lịch, Đổi lịch & Hủy lịch PT (`/member/pt-booking`)**: Đặt lịch (`sp_dat_lich_hen_pt`), Đổi lịch trong modal chi tiết (`sp_doi_lich_hen_pt`), Hủy lịch (`sp_huy_lich_hen_pt`).
  - **Lịch sử & Đánh giá (`/member/history`)**: 4 tabs dữ liệu thật từ PostgreSQL.
- **Chính sách xếp hạng hội viên mới (`step11_membership_ranking_policy.sql`)**:
  - Hội viên mới mặc định `UNRANKED` (`HOI_VIEN.MaHang = NULL`, chiết khấu `0%`), không fallback `SILVER`.
  - Cập nhật `HANG_HOI_VIEN` (`SILVER`: `5.000.000đ` / `5%`, `GOLD`: `15.000.000đ` / `10%`, `PLATINUM`: `30.000.000đ` / `15%`), `fn_xet_hang_hoivien`, `fn_tinh_giamgia_theo_hang`, chuyển **15/15** truy vấn backend sang `LEFT JOIN HANG_HOI_VIEN`, cập nhật Front Desk/POS/Member/HQ UI & Stitch, bảo toàn nguyên vẹn hạng hội viên cũ trên `fitnesslife_dev`.
- **Đồng bộ `origin/main` (`1556beb`)**:
  - Đã merge `origin/main` (PR #11) tại `e809b10` và giải quyết xung đột duy nhất ở `server/src/middleware/error.middleware.ts` (giữ nguyên mã lỗi HQ và Hoàng).

## Test Evidence
- `client/`: `npm run lint` (0 warnings, 0 errors across 110 files), `npm run typecheck` (0 errors), `npm test` (**7/7 files, 30/30 tests PASS**), `npm run build` (**PASS**).
- `server/`: `npm run lint` (0 warnings, 0 errors across 96 files), `npm run typecheck` (0 errors), `npm run build` (**PASS**), Hoàng & Foundation tests (**21/21 PASS**, `0 fail`).
- `server/tests/hq.test.ts`: **0/5 PASS (5 cancelled)** — lỗi `42501: permission denied for table lich_su_cong_tac` thuộc PR #11 đã có trên `main`, không thuộc phạm vi PR này.
- **E2E Browser & DB (`fitnesslife_dev`)**: Đã kiểm thử thực tế toàn bộ Member Journey (bao gồm Đặt lịch → Đổi lịch `LH_HEKN7HEF96` → Hủy lịch), Kiosk conflict `409`, RBAC `403`, Invoice `400`, cross-module smoke test và 100% kiểm tra toàn vẹn dữ liệu PostgreSQL (`0` vi phạm).

## Documentation & Screenshots
- Xem đầy đủ 8 báo cáo và ảnh chụp thực tế tại `docs/hoang/final-handoff/`.

