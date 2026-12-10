# 10 — Final Handoff (Hoang Module — Auth, Kiosk & Member Portal)

## 1. Branch & Git State
- **Branch**: `feat/hoang-module` (merged with `origin/main` at `1556beb` / PR #11, includes `step11_membership_ranking_policy.sql` & PT reschedule).
- **No auto-commit/push/merge performed** after final edits — ready for team review & PR update.

## 2. How to Run Locally
1. **Database**: Start Docker container `fitnesslife-postgres-audit` (`127.0.0.1:5434`, database `fitnesslife_dev`) or install fresh DB via `psql -v ON_ERROR_STOP=1 -f database/install.sql` (`14/14` steps including `step11_membership_ranking_policy.sql`).
2. **Backend (`server/`)**: Copy `server/.env.example` to `server/.env`, configure `PGHOST`, `PGPORT`, `PGDATABASE=fitnesslife_dev`, `PGUSER`, `PGPASSWORD`, `AUTH_DATABASE_URL`, `JWT_SECRET`, then run `npm run dev`.
3. **Frontend (`client/`)**: Run `npm run dev` (`http://localhost:5173`).

## 3. External Dependencies / Honest Limitations
- **PostgreSQL Runtime**: Docker container `fitnesslife-postgres-audit` is running on `127.0.0.1:5434` (`fitnesslife_dev` verified healthy; 37 redundant test/audit/benchmark DBs cleaned up — see `docs/hoang/final-handoff/DATABASE_CLEANUP_REPORT.md`).
- **HQ Module Tests (`server/tests/hq.test.ts`)**: `0/5 PASS (5 cancelled)` under `app_runtime_user` due to pre-existing PR #11 `42501: permission denied for table lich_su_cong_tac` on `origin/main`.
- **Google OAuth & SMTP Email**: `POST /api/v1/auth/google` returns `503 OAUTH_NOT_CONFIGURED` until `GOOGLE_CLIENT_ID` + Google ID token verifier are configured; `register`/`forgot-password` report `emailServiceConfigured: false` until `SMTP_HOST` is configured.
- **Payment Gateway**: `POST /api/v1/member-portal/store/payment-callback` runs in `SIMULATED_SANDBOX` mode until real VNPay/card gateway credentials & webhook secrets are provisioned.
