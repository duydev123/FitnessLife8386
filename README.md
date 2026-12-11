# FitnessLife8386

Hệ thống quản lý vận hành chuỗi phòng tập gym **FitnessLife** (PostgreSQL 16 + Express/TypeScript Modular Monolith + React/Vite/TypeScript).

## 1. Kiến trúc & Vai trò
- **Database**: PostgreSQL 16 với phân vùng theo tháng (`CHECK_IN`), Materialized Views (`mv_thong_ke_checkin_thang`, `mv_doanh_thu_thang_chinhanh`), Stored Procedures (`SECURITY DEFINER`) và 3 runtime roles tách biệt (`app_runtime_user`, `auth_runtime_user`, `hq_runtime_user`).
- **Backend (`server/`)**: Express + TypeScript, `pg` connection pools riêng cho App (`DATABASE_URL`), Auth (`AUTH_DATABASE_URL`), và Headquarters (`HQ_DATABASE_URL` — fail-closed nếu thiếu).
- **Frontend (`client/`)**: React + Vite + TypeScript với 5 vai trò quản trị/hội viên (`member`, `front_desk`, `personal_trainer`, `branch_manager`, `headquarters`) và `kiosk`.

## 2. Cài đặt Database (17 bước chuẩn)
Chạy script cài đặt thống nhất [database/install.sql](database/install.sql) theo đúng thứ tự `[1/17]` → `[17/17]` trên database trống:
```bash
psql -v ON_ERROR_STOP=1 -U fitnesslife -d fitnesslife_dev -f database/install.sql
```
Bao gồm:
1. `schema/01_base_tables.sql` (bảng nghiệp vụ nền tảng)
2. `business/01_invoice_loyalty_activation.sql` & `business/02_pt_booking_commission.sql` (hóa đơn, điểm thưởng, hạng hội viên, PT booking)
3. `optimization/*` (indexes S1, phân vùng tháng `CHECK_IN` S2, Materialized Views S3, partition maintenance)
4. `business/03_branch_checkin_capacity.sql` & `business/04_inventory_transfer_procedures.sql` + `security/01_least_privilege_roles.sql`
5. `schema/02_auth_tables_and_procedures.sql` → `business/07_hq_catalog_and_mv_procedures.sql` (Auth schema, `DICH_VU_CHI_NHANH`, DEC-09/10 & F-03, chính sách `UNRANKED`, `sp_hq_*`)
6. `security/02_checkout_idempotency.sql` (bảng `CHECKOUT_IDEMPOTENCY` lưu trữ bền vững trong PostgreSQL)
7. `security/03_qr_pass_anti_replay.sql` (bảng `QR_PASS_TOKEN` cấp phát QR động dùng một lần, TTL 5 phút, chống replay atomic)

## 3. Cấu hình & Chạy Local
1. **Backend (`server/.env`)**:
   - `PORT=4000`, `CORS_ORIGIN=http://localhost:5173`
   - `DATABASE_URL` (role `fitnesslife_app`)
   - `AUTH_DATABASE_URL` (role `fitnesslife_auth`)
   - `HQ_DATABASE_URL` (role `fitnesslife_hq` — bắt buộc cho các endpoint `/api/v1/hq/*`)
   - `JWT_SECRET`, `JWT_EXPIRES_IN`, `QR_SIGNING_SECRET` (tùy chọn; mặc định kế thừa `JWT_SECRET`)
2. **Chạy Backend & Frontend**:
   ```bash
   cd server && npm install && npm run dev
   cd client && npm install && npm run dev
   ```
3. **Quality Gates**:
   ```bash
   cd server && npm run lint && npm run typecheck && npm run build && npm test
   cd client && npm run lint && npm run typecheck && npm test && npm run build
   ```

## 4. Hạng mục giới hạn ngoài phạm vi (`BLOCKED`)
- **Google OAuth**: yêu cầu `GOOGLE_CLIENT_ID` hợp lệ (mặc định trả `503 OAUTH_NOT_CONFIGURED`).
- **Email SMTP**: yêu cầu `SMTP_HOST` (mặc định trả `emailServiceConfigured: false`).
- **Camera quét QR phần cứng Kiosk**: phụ thuộc thiết bị có webcam/scanner.

