# 15 — Final Release Readiness

## Kiểm tra Definition of Done
- [x] Không còn CRITICAL findings (0).
- [x] Không còn HIGH findings (0 — `F-REV-01` & `F-REV-02` đã xử lý & có unit/integration test).
- [x] Complete Profile UI (`/complete-profile`) hoàn thành & có test.
- [x] QR decoding (`jsqr`) hoạt động & có unit test (`parseMemberQrPayload`).
- [x] PT rescheduling gọi `CALL public.sp_doi_lich_hen_pt(...)`.
- [x] External webhook `/store/webhook` bắt buộc HMAC signature + kiểm tra `amount`/`paymentMethod`/`transactionRef`.
- [x] Auth rate limiting (`429`) hoạt động trên `authRouter`.
- [x] Payment expiration (`15 phút`) tính theo PostgreSQL `LOCALTIMESTAMP` & `AT TIME ZONE`, hết lỗi báo quá hạn giả trên hóa đơn mới.
- [x] `ErrorPages.tsx` & `KioskLayout.tsx` đã Việt hóa và lấy giờ mở cửa động từ DB.
- [x] Quality gates `server/` (21/21 tests) & `client/` (21/21 tests) PASS, production build sạch.
- [x] Database integrity (`fitnesslife_dev`) 10/10 PASS, cross-module smoke test PASS.
- [!] Google OAuth & SMTP: ghi nhận `BLOCKED` do chưa có credentials thật.

**Final Release Verdict**: **READY FOR PR** (`APPROVE` cho phạm vi Hoàng trên `feat/hoang-module`).

