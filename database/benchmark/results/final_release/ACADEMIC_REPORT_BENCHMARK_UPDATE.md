# Academic Report Benchmark Update (`refactor/database-structure`)

Use the verified tables in [FINAL_RELEASE_BENCHMARK_REPORT.md](file:///C:/FitnessLife/FitnessLife8386/database/benchmark/results/final_release/FINAL_RELEASE_BENCHMARK_REPORT.md) to update the Advanced Database Systems academic report:

1. **Dataset & Equivalence:** `779,487` total seeded records across 17 tables (`775,591` rows across the 13 audited tables in `dataset_consistency.json`, including `350,000` `CHECK_IN` rows, `75,000` members, `80,000` invoices) cloned identically across `S0`–`S3` (`checksum = 688049524769`, `consistent = true`).
2. **Query Speedups (`S0` → `S3` client wall-clock median / server EXPLAIN execution):**
   - `Q01`: `6.217 ms` → `0.947 ms` (**6.56×**, `837 → 8` blocks)
   - `Q03`: `15.719 ms` → `1.447 ms` (**10.86×**, `4,111 → 24` blocks)
   - `Q04`: `603.833 ms` → `1.305 ms` (**462.71×**, `4,033 → 3` blocks)
   - `Q05`: `12.551 ms` → `1.436 ms` (**8.74×**, `4,034 → 12` blocks)
   - `Q06`: `37.410 ms` → `0.845 ms` (**44.27×**, `1,280 → 8` blocks)
   - `Q07`: `17.574 ms` → `1.388 ms` (**12.66×**, `1,281 → 4` blocks)
   - `Q08`: `15.985 ms` → `1.061 ms` (**15.07×**, `1,286 → 13` blocks)
3. **Storage & Refresh Trade-off:** Total DB size `134.67 MB` (`S0`) → `227.76 MB` (`S3`), MV `0.23 MB`, `CONCURRENTLY` refresh `804.908 ms` median.
4. **Concurrency (50 clients, official `sp_checkin` + `sp_checkout`):** Single-branch `CN01` `136.35 TPS` (`P95 = 375.15 ms`) vs 12-branch distributed `468.19 TPS` (`P95 = 73.68 ms`), `0` deadlocks, `0` technical errors.
5. **Security Hardening Overhead:** `CHECKOUT_IDEMPOTENCY` SQL lock+insert `2.145 ms` median; `QR_PASS_TOKEN` issue+revoke `2.439 ms` median; atomic QR consume+check-in `1.929 ms` median; 10-Kiosk concurrent single-QR race `1` winner / `9` rejected.

