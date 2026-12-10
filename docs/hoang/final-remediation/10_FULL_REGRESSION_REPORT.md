# 10 — Full Regression Report

- **Server (`server/`)**:
  - `npm run lint` (`oxlint src`): **0 warnings, 0 errors** (90 files).
  - `npm run typecheck` (`tsc --noEmit`): **PASS**.
  - `npm test` (`tsx --test`): **21/21 PASS** (gồm `Backend Foundation Tests`, `Hoang Module`, `F-REV-01` webhook HMAC, `F-REV-02` auth rate limiter, `F-REV-10` P0001 mapping, và `Live PostgreSQL integration check`).
  - `npm run build` (`tsc`): **PASS**.
- **Client (`client/`)**:
  - `npm run lint` (`oxlint`): **0 warnings, 0 errors** (107 files).
  - `npm run typecheck` (`tsc -b --noEmit`): **PASS**.
  - `npm test` (`vitest run`): **6/6 files, 21/21 tests PASS** (gồm `hoang_remediation.test.tsx`).
  - `npm run build` (`tsc -b && vite build`): **PASS** (1674 modules; xác minh `client/dist/assets/*.js` không chứa `Chuyển nhanh vai trò`).
- **Live Browser E2E**: Luồng Checkout → Payment (`HD_HCUIJS1EC2`, không còn cảnh báo quá 15p) → Result → Invoice Detail → My Invoices, ErrorPages (403/404 tiếng Việt), Kiosk dynamic hours (`00:00 – 23:59`) — **PASS**.

