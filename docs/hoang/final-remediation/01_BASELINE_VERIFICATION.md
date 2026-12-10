# 01 — Baseline Verification

- **Branch**: `feat/hoang-module` (HEAD `25741cb`, `origin/main` `f1b9212`)
- **Previous Review Score**: `92.0%` (`APPROVE WITH CONDITIONS`)
- **Environment**: PostgreSQL `fitnesslife-postgres-audit` (`fitnesslife_dev`, `TimeZone = Etc/UTC`), Backend `http://localhost:4000`, Frontend `http://localhost:5173`.
- **Reproduced Root Causes**:
  - `F-REV-08`: `HOA_DON.NgayLap` là `TIMESTAMP` (không timezone) lưu UTC, `pg` parse theo giờ local (`+07:00`) làm lệch 7 giờ so với `Date.now()` khi tính `isExpired`.
  - `F-REV-01`..`F-REV-14`: Đã đối chiếu trực tiếp từng file nguồn trước khi chỉnh sửa và giữ nguyên toàn bộ dữ liệu trên `fitnesslife_dev`.

