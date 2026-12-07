# Báo cáo Tương thích Benchmark (`BENCHMARK_COMPATIBILITY_REPORT.md`)

- **Phạm vi (`F-05`):** Cập nhật công cụ kiểm thử đồng thời `database/step6_benchmark/runners/run_concurrency.py` từ hàm tạm `fn_hoang_thuc_hien_checkin` sang thủ tục chính thức `sp_checkin` + `sp_checkout`, bảo toàn nguyên vẹn kết quả và biểu đồ lịch sử trong `database/step6_benchmark/results/` & `charts/`.
- **So sánh công bằng S0–S3:** Mọi giai đoạn (`S0`–`S3`) đều phải thực thi cùng ngữ nghĩa nghiệp vụ của `sp_checkin` & `sp_checkout` (kiểm tra gói hợp lệ, giờ mở cửa, sức chứa `CHI_NHANH.SucChua`, duy nhất phiên mở `CHECK_IN_ACTIVE`).
- **Kết quả Smoke Test trên `fitnesslife_p245_upgrade`:**
  - Lệnh: `run_concurrency.run_level("smoke_p245_upgrade", "fitnesslife_p245_upgrade", clients=2, tx_per_client=3)`
  - Kết quả: `[smoke_p245_upgrade] clients= 2 | TPS= 88.48 | median= 12.22 ms | p95= 15.05 ms | err=0.0%` (`6/6` giao dịch thành công, `0` lỗi).
- **Trạng thái Phase 2.5:** **Sẵn sàng** (chưa chạy full benchmark S0–S3 ở pha này theo đúng ràng buộc).

