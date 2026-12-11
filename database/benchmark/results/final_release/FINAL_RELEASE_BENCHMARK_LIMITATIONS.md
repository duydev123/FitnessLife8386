# FitnessLife8386 — Final Release Benchmark Limitations

1. **Docker Localhost Environment:** Benchmarks ran against PostgreSQL 16.16 in a local Docker container (`127.0.0.1:5434`). Measured `median_ms` includes ~0.8 ms localhost TCP round-trip, which differs from production LAN/WAN latency.
2. **Warm-Cache Buffer Behavior (`shared_read_blocks = 0`):** Because `effective_cache_size = 4GB` and the 227 MB `S3` database fits in OS/PostgreSQL memory after warm-up, `Shared Read Blocks = 0` reflects buffer-pool hits rather than physical SSD I/O; `Shared Read Blocks` must not be interpreted as physical disk read counts.
3. **Rollback-Isolated Write Tests:** `Q02` (`sp_checkin`), `write_overhead` (`sp_checkin`+`sp_checkout`, `sp_thanh_toan_hoa_don`), and `new_features_performance` executed inside `ROLLBACK` transactions to preserve dataset equivalence across `S0`–`S3`. WAL fsync overhead on `COMMIT` is reflected instead in the `concurrency_results.csv` suite (which committed transactions).
4. **Materialized View Staleness:** `S3` reporting speedups (`Q04` 462.71×, `Q06` 44.27×, `Q07` 12.66×) rely on pre-computed Materialized Views refreshed via `sp_hq_lam_moi_bao_cao_mv` (`~804.9 ms` median for `CONCURRENTLY` refresh).
5. **SQL vs End-to-End API Latency:** Phase 6 (`new_features_performance.json`) isolates PostgreSQL SQL execution cost (`~1.9–2.4 ms`); full HTTP Express + JWT + JSON serialization latency is higher.

