# 10 — Database Integrity Report (`fitnesslife_dev`)

Kiểm tra trực tiếp trên container `fitnesslife-postgres-audit` (database `fitnesslife_dev`) ngày 2026-12-10:

## 1. Số lượng bản ghi các bảng trọng yếu
- `HOA_DON`: **529** | `DANG_KY_GOI`: **285** | `TON_KHO`: **360** | `LICH_HEN_PT`: **205**
- `CHECK_IN`: **5007** | `CHECK_IN_ACTIVE`: **5** | `CHECK_IN_GLOBAL_ID`: **5007**
- `TAI_KHOAN`: **18** | `THIET_BI_KIOSK`: **12**

## 2. Kết quả kiểm tra toàn vẹn (12/12 PASS — 0 Vi phạm)
| Kiểm tra | Kết quả |
|---|---|
| `TON_KHO.SoLuongTon < 0` | **0** |
| `DANG_KY_GOI.SoBuoiConLai < 0` | **0** |
| Trùng `MaHoiVien` trong `CHECK_IN_ACTIVE` | **0** |
| Sai lệch `CHECK_IN_ACTIVE` vs `CHECK_IN` (`ThoiGianRa IS NULL`) | **0** / **0** |
| Sai lệch tiền `HOA_DON` (`TongTien - COALESCE(GiamGia, 0) != ThanhTien`) | **0** |
| Orphan FK trên `DANG_KY_GOI`, `LICH_HEN_PT`, `TAI_KHOAN` (6 kiểm tra) | **0** |

## 3. Phân quyền Role (`pg_roles`)
- Các role runtime (`app_runtime_user`, `auth_runtime_user`, `fitnesslife_app`, `fitnesslife_auth`, `fitnesslife_hq`, `fitnesslife_migrator`, `app_tester`) đều có `rolsuper = f`, `rolcreaterole = f`, `rolcreatedb = f`, `rolbypassrls = f` (đảm bảo least privilege).

