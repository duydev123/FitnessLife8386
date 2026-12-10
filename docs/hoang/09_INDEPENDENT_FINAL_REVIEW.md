# 09 — Independent Final Review (Auth, Kiosk & Member Portal)

## Verdict: `APPROVE`
Reviewed independently by the `Independent Final Reviewer` subagent across `server/src/modules/{auth,checkin,member-portal}`, `client/src/pages/{auth,kiosk,member}`, `client/src/app/router.tsx`, and `git diff origin/main --stat`:

1. **SQL Injection & Query Safety — PASS**: All queries use `$1, $2...` parameterized bindings or parameterized `CALL public.sp_*`.
2. **RBAC, Kiosk Security & Stored Procedures — PASS**:
   - `member-portal` routes enforce `requireAuth, requireRole(ROLES.MEMBER)` plus strict `mahoivien === memberId` ownership checks.
   - `THIET_BI_KIOSK` device auth (`scryptSync` + `timingSafeEqual`), branch binding, `kioskRateLimit` replay protection, and PII minimization (`activeSessions: []` for `KIOSK` role).
   - Official SPs used throughout (`sp_auth_*`, `sp_checkin`, `sp_checkout`, `sp_thanh_toan_hoa_don`, `sp_dat_lich_hen_pt`).
3. **Online Store & Payment Rules — PASS**: Strictly `VNPay` | `Thẻ` (`UIDEC-01`), server-side pricing, `KenhLap = 'Online'` with `MaNhanVien = NULL`, optional HMAC-SHA256 callback signature verification.
4. **Google OAuth & Email Verification Honesty — PASS**: Returns `503 OAUTH_NOT_CONFIGURED` / `emailServiceConfigured: false` when unconfigured.
5. **Other Modules Intact — PASS**: `front-desk`, `trainer`, `branch-manager`, `hq`, `branches`, `reports`, `inventory`, `invoices`, `members`, `memberships`, `pt` remain intact.
