# 07 — Test & Build Report (Auth, Kiosk & Member Portal)

## 1. Server (`server/`)
- `npm run lint` (`oxlint src`): **0 warnings, 0 errors** (89 files)
- `npm run typecheck` (`tsc --noEmit`): **PASS**
- `npm test` (`tsx --test tests/**/*.test.ts`): **17 passed, 0 failed, 1 skipped**
  - `Backend Foundation Tests`: 11/11 passed
  - `Hoang Module — Auth, Kiosk Security & Member Portal API`: 6 passed, 1 skipped (`Live PostgreSQL integration check` skipped because Docker Desktop / PostgreSQL on `127.0.0.1:5434` was stopped in this environment)
- `npm run build` (`tsc`): **PASS**

## 2. Client (`client/`)
- `npm run lint` (`oxlint`): **0 warnings, 0 errors** (98 files)
- `npm run typecheck` (`tsc -b --noEmit`): **PASS**
- `npm test` (`vitest run`): **5 test files, 18 tests passed (18)**
  - `tests/foundation.test.tsx`: 4/4 passed
  - `tests/shared_ui.test.tsx`: 3/3 passed
  - `tests/hoang_auth_kiosk_member.test.tsx`: 4/4 passed
  - `tests/dashboard.test.tsx`: 4/4 passed
  - `tests/branch-manager-features.test.tsx`: 3/3 passed
- `npm run build` (`tsc -b && vite build`): **PASS**
