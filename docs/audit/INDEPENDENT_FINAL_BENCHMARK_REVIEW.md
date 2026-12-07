# Báo cáo Kiểm tra Độc lập Benchmark Cuối cùng (`INDEPENDENT_FINAL_BENCHMARK_REVIEW.md`)

- **Chế độ:** Kiểm tra độc lập chỉ đọc (`Task S`, subagent `98bd9598`).
- **Phán quyết Benchmark:** **`VERIFIED WITH LIMITATIONS`**

## 1. Xác minh Tính công bằng & Tương đương
- **Dataset (`dataset_equivalence.json`):** `S0`–`S3` có cùng `75,000` `HOI_VIEN`, `80,000` `HOA_DON`, `350,426` `CHECK_IN`, `75,000` `LICH_HEN_PT`, `192` `DICH_VU_CHI_NHANH`, cùng `hv_fp` và `hd_fp`.
- **Fingerprint (`Q01`, `Q03`–`Q08`):** Trùng khớp 100% SHA-256 trên cả `S0`, `S1`, `S2`, `S3`.
- **Thủ tục chính thức:** Xác nhận `Q02`, write-performance, và `run_concurrency.py` đều gọi `sp_checkin` + `sp_checkout`.

## 2. Ghi nhận Giới hạn Trung thực
1. **Các truy vấn chậm nhẹ sau tối ưu:** `Q03` (`S1 -> S2`: `0.0545 -> 0.0785 ms`), `Q04` (`S1 -> S2`: `523.301 -> 532.095 ms`, giải quyết ở `S3`: `0.064 ms`), `invoice_create_and_pay` (`S0 -> S1`: `7.508 -> 7.842 ms`).
2. **Mục tiêu `P95 < 50 ms` khi đồng thời (`concurrency_summary.csv`):** Đạt ở **L1 (`1` client)** và **L2 (`5` clients)**; vượt `50 ms` từ **L3–L5 (`10–50` clients)** do tuần tự hóa khóa chi nhánh `CN01` (0.0% lỗi kỹ thuật). `S1` không chạy concurrency (chỉ chạy `S0`, `S2`, `S3`).
3. **Toàn vẹn (`integrity_summary.json`):** `S1`, `S2`, `S3` đạt `parity_ok = true`; `S0` có `check_in = 359,526` vs `check_in_global_id = 350,426` vì `S0` unpartitioned không gắn `trg_checkin_global_id`.
4. **Biểu đồ:** Đủ `10/10` tệp PNG hợp lệ trong `database/step6_benchmark/charts/final/`.

