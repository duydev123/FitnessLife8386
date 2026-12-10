# 10 — Final Handoff (Hoang Module — Auth, Kiosk & Member Portal)

## 1. Branch & Git State
- **Branch**: `feat/hoang-module` (merged with `origin/main` at `f1b9212`).
- **No auto-commit/push/merge performed** after final edits — ready for team review & PR.

## 2. How to Run Locally
1. **Database**: Start Docker container `fitnesslife-postgres-audit` (`127.0.0.1:5434`) or install fresh DB via `psql -v ON_ERROR_STOP=1 -f database/install.sql`.
2. **Backend (`server/`)**: Copy `server/.env.example` to `server/.env`, configure `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`, optional `AUTH_DATABASE_URL`, `JWT_SECRET`, then run `npm run dev`.
3. **Frontend (`client/`)**: Run `npm run dev` (`http://localhost:5173`).

## 3. External Dependencies / Honest Limitations
- **PostgreSQL Runtime**: Docker Desktop was stopped during the final test run (`127.0.0.1:5434` unreachable), so live PostgreSQL E2E tests were skipped (`1` skipped in `server`). Start Docker and re-run `cd server && npm test` to verify live DB calls.
- **Google OAuth & SMTP Email**: `POST /api/v1/auth/google` returns `503 OAUTH_NOT_CONFIGURED` until `GOOGLE_CLIENT_ID` + Google ID token verifier are configured; `register`/`forgot-password` report `emailServiceConfigured: false` until `SMTP_HOST` is configured.
- **Payment Gateway**: `POST /api/v1/member-portal/store/payment-callback` runs in `SIMULATED_SANDBOX` mode until real VNPay/card gateway credentials & webhook secrets are provisioned.
