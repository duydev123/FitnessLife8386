# 09 — FULL E2E TEST REPORT

Kiểm thử thực tế trên trình duyệt (`http://localhost:5173`, API `http://localhost:4000/api/v1`, DB `fitnesslife_dev`):

1. **Member (`/member/memberships`)**: **PASS** — Breadcrumb hiển thị `Cổng hội viên > Gói tập của tôi`, Sidebar footer hiển thị `Hội viên`, `0` lỗi console.
2. **Trainer (`/trainer/sessions`)**: **PASS** — Biểu đồ & đánh giá tải sạch, `0` lỗi React duplicate key (`0`, `1` đã sửa).
3. **Branch Manager**:
   - `/branch-manager/member-care`: **PASS** — `0` lỗi React duplicate key (`HV0001` đã sửa), `320×568` không tràn ngang.
   - `/branch-manager/invoices`: `POST /api/v1/invoices/:id/cancel` khớp contract (sửa lỗi `PATCH` 404 và sửa alias chữ hoa/thường `MaChiNhanh` trong `invoices.service.ts`).
   - `/branch-manager/staff`: **PASS** — Trả `NotFoundPage` (không còn `ScaffoldPage`).
4. **Front Desk (`/front-desk/checkin`)**: **PASS** — Trả `NotFoundPage` (không còn `ScaffoldPage`), `0` lỗi console.
5. **Headquarters (`/hq`, `/hq/catalog`, `/hq/hr-transfers`)**: **PASS** — Nút `Làm mới` gọi `POST /api/v1/reports/hq/overview/refresh` trả **`200 OK`**; lưu `CN01` qua `PATCH /api/v1/hq/branches/CN01` trả **`200 OK`**; nút CTA đọc đúng `Thêm chi nhánh` / `Thêm nhân viên`; `320×568` không tràn ngang.
6. **Kiosk (`/kiosk`)**: **PASS** — Tra cứu `HV0001` trả `409 Conflict` đúng nghiệp vụ.

