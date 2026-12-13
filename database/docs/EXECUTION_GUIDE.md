# EXECUTION GUIDE — HƯỚNG DẪN TÁI LẬP THỰC NGHIỆM (WINDOWS / POWERSHELL)

## 1. Chuẩn bị PostgreSQL 16 cô lập (Port 54399)
```powershell
$pgbin = "C:\Program Files\PostgreSQL\16\bin"
$pgdata = "$env:TEMP\pg_hoang_bench"
& "$pgbin\initdb.exe" -D $pgdata -U postgres -E UTF8 --locale=C -A trust
Add-Content "$pgdata\postgresql.conf" "`nport = 54399`ntrack_io_timing = on`n"
& "$pgbin\pg_ctl.exe" -D $pgdata -l "$pgdata\logfile.log" start
```

## 2. Tạo DB Baseline S0, nạp DDL, Trigger Huy & Seed Data
```powershell
cd C:\FitnessLife\FitnessLife8386
& "$pgbin\psql.exe" -h 127.0.0.1 -p 54399 -U postgres -c "CREATE DATABASE fitnesslife_hoang_s0 ENCODING 'UTF8';"
& "$pgbin\psql.exe" -h 127.0.0.1 -p 54399 -U postgres -d fitnesslife_hoang_s0 -v ON_ERROR_STOP=1 -f "database\table.sql"
git show origin/feat/huy-physical-db:database/step3_hoadon_hang.sql | & "$pgbin\psql.exe" -h 127.0.0.1 -p 54399 -U postgres -d fitnesslife_hoang_s0 -v ON_ERROR_STOP=1
$env:PGPASSWORD = "trust"
git show origin/feat/huy-physical-db:database/step4_seed_data.py | python - --host 127.0.0.1 --port 54399 --dbname fitnesslife_hoang_s0 --user postgres
& "$pgbin\psql.exe" -h 127.0.0.1 -p 54399 -U postgres -d fitnesslife_hoang_s0 -v ON_ERROR_STOP=1 -f "database\hoang_dependencies\temporary_functions\01_checkin_procedure.sql" -f "database\hoang_dependencies\temporary_functions\02_pt_commission_function.sql" -f "database\hoang_dependencies\temporary_functions\04_branch_capacity_ref.sql" -c "ANALYZE;"
python database\step6_benchmark\runners\validate_data.py
```

## 3. Chạy Benchmark S0 → S1 → S2 → S3
```powershell
python database\step6_benchmark\runners\run_benchmark.py --state S0_baseline --dbname fitnesslife_hoang_s0

& "$pgbin\psql.exe" -h 127.0.0.1 -p 54399 -U postgres -c "CREATE DATABASE fitnesslife_hoang_s1 TEMPLATE fitnesslife_hoang_s0;"
& "$pgbin\psql.exe" -h 127.0.0.1 -p 54399 -U postgres -d fitnesslife_hoang_s1 -v ON_ERROR_STOP=1 -f "database\step5_optimization\02_create_indexes.sql"
python database\step6_benchmark\runners\run_benchmark.py --state S1_index --dbname fitnesslife_hoang_s1

& "$pgbin\psql.exe" -h 127.0.0.1 -p 54399 -U postgres -c "CREATE DATABASE fitnesslife_hoang_s2 TEMPLATE fitnesslife_hoang_s1;"
& "$pgbin\psql.exe" -h 127.0.0.1 -p 54399 -U postgres -d fitnesslife_hoang_s2 -v ON_ERROR_STOP=1 -f "database\step5_optimization\03_partition_check_in.sql" -f "database\step5_optimization\07_partition_maintenance.sql"
python database\step6_benchmark\runners\run_benchmark.py --state S2_partition --dbname fitnesslife_hoang_s2

& "$pgbin\psql.exe" -h 127.0.0.1 -p 54399 -U postgres -c "CREATE DATABASE fitnesslife_hoang_s3 TEMPLATE fitnesslife_hoang_s2;"
& "$pgbin\psql.exe" -h 127.0.0.1 -p 54399 -U postgres -d fitnesslife_hoang_s3 -v ON_ERROR_STOP=1 -f "database\step5_optimization\05_reporting_views.sql"
python database\step6_benchmark\runners\run_benchmark.py --state S3_summary --dbname fitnesslife_hoang_s3 --use-s3
```

## 4. Chạy Concurrency, Storage, Write Overhead, Regression & Charts
```powershell
python database\step6_benchmark\runners\run_storage.py
python database\step6_benchmark\runners\run_write_performance.py
python database\step6_benchmark\runners\run_concurrency.py
python database\hoang_dependencies\temporary_functions\03_pt_overbooking_test.py
& "$pgbin\psql.exe" -h 127.0.0.1 -p 54399 -U postgres -d fitnesslife_hoang_s3 -v ON_ERROR_STOP=1 -f "database\step5_optimization\tests\regression_test.sql"
python database\step6_benchmark\runners\generate_charts.py
```

