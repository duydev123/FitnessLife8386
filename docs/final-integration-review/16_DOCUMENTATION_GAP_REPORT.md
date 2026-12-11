# 16 — DOCUMENTATION GAP REPORT

1. **`docs/database.md` & `docs/api.md`**: `docs/database.md` đã được cập nhật chính sách hạng `UNRANKED` (`step11`), nhưng `docs/api.md` cần bổ sung mô tả endpoint `step12` HQ (`/hq/*`), `PATCH /member-portal/pt/appointments/:id/reschedule` và thống nhất `POST /invoices/:id/cancel`.
2. **`design/DESIGN_SYSTEM.md` & `docs/SHARED_UI_GUIDE.md`**: Đang lệch với `client/src/styles/tokens.css` & `client/index.html` (`#242424`/`Inter`/`240px` vs `#18181b`/`Be Vietnam Pro`/`268px`) — cần đồng bộ 1 chiều giữa spec và code trước khi nộp báo cáo học thuật.
3. **Báo cáo học thuật**: Cần cập nhật phần chính sách hạng hội viên chính thức (`UNRANKED MaHang = NULL` dưới `5M`, `SILVER 5M/5%`, `GOLD 15M/10%`, `PLATINUM 30M/15%`), bổ sung kiến trúc `step12_hq_procedures.sql` (`fitnesslife_hq`) và kết quả kiểm thử tích hợp cuối cùng sau khi khắc phục các lỗi Critical/High.
4. **File `.env.example` vs `.env` cục bộ**: `server/.env.example` đã có `HQ_DATABASE_URL` và `HQ_PG*`, nhưng hướng dẫn cài đặt cần nhấn mạnh bước tạo `hq_runtime_user` (`GRANT fitnesslife_hq`) và chạy `step12_hq_procedures.sql` khi nâng cấp từ `fitnesslife_dev` cũ.

