# Kế hoạch Commit Đề xuất (`PROPOSED_COMMIT_PLAN.md`)

> **Lưu ý:** Chưa thực hiện commit nào; chỉ thực thi sau khi có phê duyệt. Trước khi stage, xóa `database/step6_benchmark/runners/__pycache__/`.

1. **Commit 1 — Tích hợp CSDL & Khắc phục Lõi:**
   - `database/step3_hoadon_hang.sql`, `database/step3_vd02_vd05.sql`, `database/step4_seed_data.py`, `database/step5_optimization/01_index_inventory.sql`
   - Message: `fix(db): remediate PT balance, annual spending, and seed integrity`
2. **Commit 2 — Thủ tục Nghiệp vụ, Partition & Bảo mật (`DEC-01`–`DEC-06`, `SEC-01`, `PART-01`):**
   - `database/step5_optimization/07_partition_maintenance.sql`, `database/step7_branch_checkin.sql`, `database/step7_inventory_procedures.sql`, `database/step7_security_hardening.sql`
   - Message: `feat(db): add atomic check-in/inventory procedures and least-privilege security`
3. **Commit 3 — Schema Xác thực & Đồng bộ UI–DB (`DEC-07`, `UIDEC-01`–`UIDEC-08`):**
   - `database/step8_auth_schema.sql`, `database/step9_ui_database_alignment.sql`, `database/tests/test_phase_a_auth.py`, `database/tests/test_phase_b_alignment.py`
   - Message: `feat(db): add authentication schema and HQ/branch-service alignment`
4. **Commit 4 — Quy tắc Nghiệp vụ Cuối cùng (`DEC-09`, `DEC-10`, `F-02`, `F-03`):**
   - `database/step10_final_business_rules.sql`, `database/tests/test_phase243_rules.py`, `database/tests/test_f03_rescheduling.py`
   - Message: `feat(db): add inventory thresholds, branch suspension, and F-03 PT rescheduling`
5. **Commit 5 — Công cụ & Bằng chứng Benchmark Cuối cùng (`S0`–`S3`):**
   - `database/step6_benchmark/runners/run_concurrency.py`, `database/step6_benchmark/runners/run_final_benchmark.py`, `database/step6_benchmark/results/final/`, `database/step6_benchmark/charts/final/`
   - Message: `perf(db): add S0-S3 final benchmark suite, raw results, and 10 charts`
6. **Commit 6 — Đồng bộ Thiết kế Stitch, Báo cáo Kiểm toán & Chuyển giao Đội ngũ:**
   - `design/`, `docs/audit/`, `docs/team-handoff/`
   - Message: `docs(db): sync Stitch specs, audit reports, and team handoff package`

