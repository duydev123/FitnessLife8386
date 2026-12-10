# 11 — Database Integrity Report (`fitnesslife_dev`)

Kiểm tra đọc-chỉ (read-only) sau toàn bộ các lượt kiểm thử trên `fitnesslife_dev` bằng role `app_runtime_user`:

- `TON_KHO.SoLuongTon < 0`: **0**
- `DANG_KY_GOI.SoBuoiConLai < 0`: **0**
- Trùng `MaHoiVien` trong `CHECK_IN_ACTIVE`: **0**
- Orphan FK (`HOA_DON`, `CHI_TIET_DICH_VU`, `CHI_TIET_SAN_PHAM`, `DANG_KY_GOI`, `CHECK_IN`, `LICH_HEN_PT`): **0**
- Sai lệch toán học `HOA_DON` (`TongTien - COALESCE(GiamGia, 0) != ThanhTien`): **0**
- Quyền thực thi `sp_doi_lich_hen_pt` cho `app_runtime_user`: `true`

