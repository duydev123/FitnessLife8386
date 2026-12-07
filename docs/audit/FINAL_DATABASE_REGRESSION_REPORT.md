# Báo cáo Kiểm thử Hồi quy Cuối cùng (`FINAL_DATABASE_REGRESSION_REPORT.md`)

Tất cả các bộ kiểm thử dưới đây được chạy **sau khi áp dụng các bản vá `F-01`, `F-02`, `F-05`** trên Docker PostgreSQL `16.16`:

| Nhóm kiểm thử | Passed | Failed | Not Verified | Bằng chứng / Ghi chú |
|---|---:|---:|---:|---|
| Authentication (`Suite A`) | 19 | 0 | 0 | `fitnesslife_p245_reg_a`: trùng email, token đồng thời, xoay vòng refresh token, cách ly role |
| Authorization & UI–DB Alignment (`Suite B`) | 15 | 0 | 0 | `fitnesslife_p245_reg_b`: `fitnesslife_hq`, `fitnesslife_app`, `fitnesslife_auth`, 3 phương thức thanh toán |
| Invoice, Loyalty & Membership (`test_step3_hoadon_hang.sql`) | 12 | 0 | 0 | `fitnesslife_p245_reg`: `TEST 1A`–`TEST 6B` PASS |
| `DEC-09` & `DEC-10` (`Suite C`) | 23 | 0 | 0 | Bao gồm `ThreadPoolExecutor` đồng thời, 0 deadlock |
| `F-03` PT Rescheduling (`test_f03_rescheduling.py`) | 22 | 0 | 0 | `F03-01`–`F03-22` (bao gồm tranh chấp đồng thời & phân quyền `fitnesslife_app`) |
| Concurrency (`ThreadPoolExecutor`) | 4 | 0 | 0 | Token đồng thời, `DEC09_17`, `DEC10_18`, `DEC10_19` (0 deadlock) |
| Annual Rollover (`F-06`) | 1 | 0 | 0 | `fitnesslife_p245_upgrade`: `41,538 -> 0 -> 41,538` (idempotent) |
| Benchmark Smoke Test (`F-05`) | 1 | 0 | 0 | `run_concurrency.py` (`sp_checkin` + `sp_checkout`): `6/6 tx`, `err=0.0%`, `p95=15.05 ms` |
| Migration & Schema Equivalence (`F-01`) | 2 | 0 | 0 | `fitnesslife_p245_fresh` & `fitnesslife_p245_upgrade` (`ON_ERROR_STOP=1`) |

