# 08 — SECURITY REGRESSION REPORT

- **IDOR `POST /api/v1/pt/appointments` (`F-INT-04`)**: `integration_remediation.test.ts` xác nhận `ROLES.MEMBER` đặt lịch cho `memberId` khác bị chặn với `403 FORBIDDEN`.
- **Cross-branch IDOR (`F-INT-14`, `F-INT-15`)**: `GET /pt/stats` và `GET /branches/operations/trainers/:staffId/history` chặn `BRANCH_MANAGER` truy cập HLV chi nhánh khác (`403 BRANCH_ACCESS_DENIED`).
- **Compensating Delete (`F-INT-16`)**: `createAndLinkMemberProfile` xóa `HOI_VIEN` nếu `sp_auth_lien_ket_hoi_vien` lỗi, không để lại hồ sơ orphan.
- **Rate Limiting & Fail-Closed HQ (`F-INT-07`, `F-INT-17`)**: `POST /auth/logout` áp dụng `authRateLimiters.refresh`; `authRateLimit` và `kioskRateLimit` tự dọn entry hết hạn; `hqPool` fail-closed khi thiếu `HQ_DATABASE_URL`.
- **Webhook HMAC & Auth (`F-REV-01`, `F-REV-02`, `F-REV-10`)**: `hoang_remediation_security.test.ts` 3/3 PASS.

