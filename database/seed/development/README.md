# FitnessLife8386 — Development Database Seed

Bộ seed phát triển chuẩn cho PostgreSQL 16 (`fitnesslife_dev`), tuân thủ đầy đủ schema Step 1–10, Stored Procedures, Triggers, Constraints, Partitioning và Authentication (`scrypt`).

## Yêu cầu
- Python 3.10+
- `pip install -r database/seed/development/requirements.txt`
- Database `fitnesslife_dev` đã cài đặt schema từ `database/install.sql`

## Cách chạy
```powershell
$env:PGHOST="127.0.0.1"
$env:PGPORT="5434"
$env:PGDATABASE="fitnesslife_dev"
$env:PGUSER="fitnesslife"
$env:PGPASSWORD="<admin_password>"
$env:DEV_SEED_PASSWORD="<demo_account_password>"

python database/seed/development/seed_dev.py --verify
```

## Kiểm tra tính toàn vẹn độc lập
```powershell
psql -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 5434 -U fitnesslife -d fitnesslife_dev -f database/seed/development/verify_seed.sql
```

