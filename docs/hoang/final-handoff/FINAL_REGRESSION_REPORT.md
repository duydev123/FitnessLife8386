# FINAL REGRESSION REPORT — HOÀNG MODULE

Chạy sau khi merge `origin/main` (`1556beb`, PR #11) và hoàn thiện UI Đổi lịch PT (`MemberPtBookingPage.tsx`).

## 1. Frontend Quality Gates (`client/`)

| Kiểm tra | Lệnh | Kết quả | Chi tiết |
|---|---|---|---|
| Lint | `npm run lint` (`oxlint`) | **PASS** | `0 warnings, 0 errors` trên `110` files |
| Typecheck | `npm run typecheck` (`tsc -b --noEmit`) | **PASS** | `0` lỗi TypeScript |
| Unit & Component Tests | `npm test` (`vitest run`) | **PASS** | **7/7 files, 30/30 tests PASS** (`hoang_remediation.test.tsx`: 3, `hoang_memberships.test.tsx`: 9, `foundation.test.tsx`: 4, `shared_ui.test.tsx`: 3, `hoang_auth_kiosk_member.test.tsx`: 4, `dashboard.test.tsx`: 4, `branch-manager-features.test.tsx`: 3) |
| Production Build | `npm run build` (`tsc -b && vite build`) | **PASS** | `dist/` build thành công |

## 2. Backend Quality Gates (`server/`)

| Kiểm tra | Lệnh | Kết quả | Chi tiết |
|---|---|---|---|
| Lint | `npm run lint` (`oxlint src`) | **PASS** | `0 warnings, 0 errors` trên `96` files |
| Typecheck | `npm run typecheck` (`tsc --noEmit`) | **PASS** | `0` lỗi TypeScript |
| Build | `npm run build` (`tsc`) | **PASS** | Biên dịch `dist/` thành công |
| Hoàng & Foundation Tests | `npx tsx --test tests/foundation.test.ts tests/hoang_auth_kiosk_member.test.ts tests/hoang_remediation_security.test.ts` | **PASS** | **21/21 tests PASS**, `0 fail`, `0 cancelled`, `0 skipped` |

## 3. Tách riêng kết quả module ngoài phạm vi (PR #11 — HQ Backend)

- `server/tests/hq.test.ts`: **0/5 PASS (5 cancelled)** khi chạy dưới tài khoản least-privilege `app_runtime_user` do lỗi phân quyền `42501: permission denied for table lich_su_cong_tac` trong module HQ của PR #11.
- Đây là lỗi đã có sẵn trên `origin/main` (`1556beb`), không thuộc phạm vi module của Hoàng và không sửa thay trong PR của Hoàng.

