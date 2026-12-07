# So sánh Schema Cài mới vs Nâng cấp (`FRESH_UPGRADE_SCHEMA_COMPARISON.md`)

So sánh trực tiếp catalog PostgreSQL `16.16` giữa `fitnesslife_p245_fresh` (cài từ DB trống) và `fitnesslife_p245_upgrade` (nâng cấp từ `fitnesslife_p222_utc` 779k+ dòng):

| Hạng mục so sánh | `fitnesslife_p245_fresh` | `fitnesslife_p245_upgrade` | Chênh lệch & Giải thích |
|---|---:|---:|---|
| Quan hệ không phải partition (`relkind IN ('r','p','v','m')`) | 28 | 27 | `fresh` có `check_in_global_id` (`03_partition_check_in.sql` bản mới), `upgrade` dùng partition bản `p222_utc`. Toàn bộ 24 bảng lõi/Auth/UI + `v_ton_kho_chi_nhanh` + 2 MV khớp 100%. |
| Cột bảng nghiệp vụ & Auth | Khớp 100% | Khớp 100% | Bao gồm `LICH_HEN_PT.MaDangKy`, `TON_KHO.NguongCanhBao`, `DICH_VU_CHI_NHANH`, 5 bảng Auth. |
| Triggers trên bảng lõi/Auth/UI | Đầy đủ | Đầy đủ | Chỉ chênh `trg_checkin_global_id` trên `check_in` (gắn với `check_in_global_id` ở `fresh`). |
| Hàm & Thủ tục (`fn_*`, `sp_*`) | 56 | 56 | `fresh` có `fn_sync_checkin_global_id`; `upgrade` giữ `fn_hoang_thuc_hien_checkin` (đã khóa `{fitnesslife=X/fitnesslife}`). |
| Rò rỉ quyền `PUBLIC` (`fn_*`, `sp_*`) | **0** | **0** | `PUBLIC proc leaks = []` ở cả 2 DB. |
| `SECURITY DEFINER` có `search_path=public, pg_temp` | **30/30** | **30/30** | 100% chuẩn bảo mật `SEC-01`. |

