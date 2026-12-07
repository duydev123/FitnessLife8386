# Báo cáo Xác minh Migration & Khả năng Tái lập (`FINAL_MIGRATION_VERIFICATION_REPORT.md`)

- **Môi trường:** Docker PostgreSQL `16.16`, mọi script chạy với `ON_ERROR_STOP=1`.

| Kịch bản kiểm thử | Database | Kết quả | Bằng chứng quan sát |
|---|---|---|---|
| 1. Cài đặt mới đầy đủ (`table` -> `step3` -> `step5` -> `step7` -> `step8` -> `step9` -> `step10`) | `fitnesslife_p245_fresh` | **PASS** | `P245_FRESH_OK`, 0 lỗi |
| 2. Nâng cấp từ dataset 779k+ dòng (`fitnesslife_p222_utc`) qua `step3` -> `step5_{02,05,07}` -> `step7` -> `step8` -> `step9` -> `step10` | `fitnesslife_p245_upgrade` | **PASS** | `P245_UPGRADE_OK`, có đủ `LICH_HEN_PT.MaDangKy`, `trg_lhpt_kiem_tra_goi_pt`, `fn_dong_bo_tong_chi_tieu_nam` |
| 3. Chạy lại `step8`, `step9`, `step10` (Idempotency) | `fitnesslife_p245_fresh`, `fitnesslife_p245_upgrade` | **PASS** | 0 lỗi, giữ nguyên ngưỡng & trạng thái đã cấu hình |
| 4. Kiểm tra múi giờ `Asia/Ho_Chi_Minh` & `Etc/UTC` | `fitnesslife_p245_upgrade`, `fitnesslife_p24_upgrade` | **PASS** | `REFRESH MATERIALIZED VIEW CONCURRENTLY` & rollover hoạt động chuẩn |
| 5. Rollback | Tài liệu `DATABASE_SCHEMA_DELTA.md` | **DOCUMENTED** | Các bảng/hàm Phase 2.4 độc lập, rollback không đụng dữ liệu cũ |
