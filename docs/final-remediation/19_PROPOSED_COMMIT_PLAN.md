# 19 — PROPOSED COMMIT PLAN (`integration/final-system-review`)

## Recommended Single Integration Commit
- **Commit Message**: `fix(integration): finalize system-wide business flows and resolve integration issues`
- **Included Scope**:
  - **Database**: `database/install.sql` (`[1/16]`–`[16/16]`), `database/step12_hq_procedures.sql`, `database/step13_checkout_idempotency.sql`
  - **Backend (`server/`)**: `server/src/config/database.ts`, `server/src/middleware/*RateLimit*`, `server/src/modules/auth/*`, `server/src/modules/branches/*`, `server/src/modules/dashboard/dashboard.service.ts`, `server/src/modules/inventory/*`, `server/src/modules/invoices/*`, `server/src/modules/member-care/member-care.service.ts`, `server/src/modules/member-portal/*`, `server/src/modules/memberships/*`, `server/src/modules/pt/pt.service.ts`, `server/tests/integration_remediation.test.ts`
  - **Frontend (`client/`)**: `client/src/app/router.tsx`, `client/src/components/layout/*`, `client/src/components/ui/Chart.tsx`, `client/src/config/*`, `client/src/features/invoices/invoices.api.ts`, `client/src/pages/**`, `client/src/styles/tokens.css`, `client/src/utils/membershipStatus.ts`, `client/tests/*`
  - **Design & Documentation**: `design/SCREEN_INVENTORY.md`, `docs/final-integration-review/**`, `docs/final-remediation/**`

*(Alternatively, can be split into Database+Backend, Frontend, and Docs commits if reviewers prefer multi-commit history.)*

