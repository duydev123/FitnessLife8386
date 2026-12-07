# Hướng dẫn Tái lập Benchmark (`FINAL_BENCHMARK_REPRODUCIBILITY_GUIDE.md`)

1. Khởi tạo 4 database `fitnesslife_bench_s0`..`s3` từ cùng một master dataset (`fitnesslife_p245_upgrade`).
2. Chạy bộ benchmark hợp nhất (không ghi đè dữ liệu lịch sử):
   ```powershell
   python database/step6_benchmark/runners/run_final_benchmark.py
   ```
3. Kiểm tra kết quả thô tại `database/step6_benchmark/results/final/{environment,dataset,query-performance,execution-plans,storage,write-performance,concurrency,integrity}/` và 10 biểu đồ tại `database/step6_benchmark/charts/final/`.

