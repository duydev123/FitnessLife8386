# Danh mục Đối tượng Cơ sở dữ liệu Cuối cùng (`FINAL_DATABASE_OBJECT_INVENTORY.md`)

Số liệu trích xuất trực tiếp từ catalog PostgreSQL `16.16` (`pg_class`, `pg_trigger`, `pg_proc`, `pg_roles`, `pg_constraint`, `pg_index`) trên `fitnesslife-postgres-audit`:

| Loại đối tượng (schema `public`) | `fitnesslife_p24_upgrade` | `fitnesslife_p243_fresh` | Ghi chú đối chiếu |
|---|---:|---:|---|
| Base tables (`relkind = 'r'`) | **52** | **24** | `upgrade` gồm 24 bảng + 28 partition `check_in_*` |
| Partitioned tables (`relkind = 'p'`) | **1** (`check_in`) | **0** | `fresh` test không chạy `step5` partition |
| Views (`relkind = 'v'`) | **1** (`v_ton_kho_chi_nhanh`) | **1** (`v_ton_kho_chi_nhanh`) | Tạo ở `step10_final_business_rules.sql` |
| Materialized views (`relkind = 'm'`) | **2** | **0** | `mv_doanh_thu_thang_chinhanh`, `mv_thong_ke_checkin_thang` |
| Indexes (`relkind = 'i'`) | **144** | **54** | **0** chỉ mục trùng lặp (`pg_index`) |
| Partitioned indexes (`relkind = 'I'`) | **3** | **0** | Chỉ mục trên `check_in` |
| Sequences (`relkind = 'S'`) | **2** | **1** | `seq_official_checkin_id` (+ `seq_hoang_checkin_id` ở `upgrade`) |
| Non-internal triggers | **47** | **21** | Thiếu trigger `step3` ở `upgrade` (`F-01`) |
| Functions & Procedures (`pg_proc`) | **241** (53 `fn_`/`sp_` + 188 `btree_gist`) | **238** (50 `fn_`/`sp_` + 188 `btree_gist`) | `upgrade` có `5` `fn_hoang_*` + `fn_truncate_checkin_global_id`; thiếu `3` hàm `step3` (`F-01`) |
| `SECURITY DEFINER` routines | **30** | **30** | 30/30 đều có `proconfig = {"search_path=public, pg_temp"}` |
| Foreign key constraints | **96** | — | Đầy đủ FK trên bảng lõi, `step8`, `step9` (trừ `LICH_HEN_PT.MaDangKy` ở `upgrade` do `F-01`) |

## Danh sách Roles (`pg_roles`)
- `fitnesslife` (superuser owner)
- `fitnesslife_migrator` (`NOLOGIN`, `NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, `INHERIT`)
- `fitnesslife_app` (`NOLOGIN`, `NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, `INHERIT`)
- `fitnesslife_auth` (`NOLOGIN`, `NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, `NOINHERIT`)
- `fitnesslife_hq` (`NOLOGIN`, `NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, `NOINHERIT`)

