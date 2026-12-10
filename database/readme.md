# FitnessLife8386 — Database Setup & Guidelines

- **Điểm khởi tạo Database chính thức:** `database/install.sql` (chạy tuần tự 13 bước theo [DATABASE_INSTALLATION_ORDER.md](../docs/audit/DATABASE_INSTALLATION_ORDER.md) với `ON_ERROR_STOP=on`).
- **Lệnh cài mới:**
  ```bash
  psql -v ON_ERROR_STOP=1 -U <admin_user> -d <target_db> -f database/install.sql
  ```
- **Xuất schema để vẽ ERD:** Không lưu file dump tổng hợp dư thừa trong repo; sau khi chạy `install.sql`, xuất bằng:
  ```bash
  pg_dump --schema-only --no-owner -U <user> -d <target_db> > schema_erd.sql
  ```
- **Nâng cấp DB đã có dữ liệu:** Chạy từng tệp `step*.sql` theo Mục 2 của `DATABASE_INSTALLATION_ORDER.md`.
