# PROPOSED COMMIT PLAN — `feat/hoang-module`

Hiện tại các thay đổi trước merge đã được checkpoint tại `329e6de` và đồng bộ `origin/main` tại `e809b10`. Phần thay đổi còn lại trong working tree gồm:
- `client/src/pages/member/MemberPtBookingPage.tsx`
- `client/tests/hoang_memberships.test.tsx`
- `docs/hoang/final-handoff/**` (8 báo cáo + `screenshots/`)

## Đề xuất Commit trước khi Push / Tạo PR

1. **Commit 1 — PT Reschedule UI & Unit Test**
   - Files:
     - `client/src/pages/member/MemberPtBookingPage.tsx`
     - `client/tests/hoang_memberships.test.tsx`
   - Message đề xuất:
     `feat(member-pt): add reschedule flow in appointment detail modal and unit test`

2. **Commit 2 — Final Handoff Documentation & Screenshots**
   - Files:
     - `docs/hoang/final-handoff/FINAL_FUNCTIONAL_CHECKLIST.md`
     - `docs/hoang/final-handoff/FINAL_UI_CONSISTENCY.md`
     - `docs/hoang/final-handoff/FINAL_E2E_TEST_REPORT.md`
     - `docs/hoang/final-handoff/FINAL_REGRESSION_REPORT.md`
     - `docs/hoang/final-handoff/GIT_INTEGRATION_REPORT.md`
     - `docs/hoang/final-handoff/KNOWN_LIMITATIONS.md`
     - `docs/hoang/final-handoff/PROPOSED_COMMIT_PLAN.md`
     - `docs/hoang/final-handoff/PROPOSED_PULL_REQUEST.md`
     - `docs/hoang/final-handoff/screenshots/*.png`
   - Message đề xuất:
     `docs(hoang): add final handoff reports and E2E verification screenshots`

> Lưu ý: Không sử dụng `git add .` bừa bãi; kiểm tra `git status` để bảo đảm không stage `.env`, credentials hoặc file tạm. Chưa thực hiện `git commit` hay `git push` cho tới khi người dùng phê duyệt.

