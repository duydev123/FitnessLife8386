# Sơ đồ Thực thể – Liên kết (ERD) Phân hệ Xác thực

```mermaid
erDiagram
    HOI_VIEN ||--o| TAI_KHOAN : "MaHoiVien (UNIQUE, NULL)"
    NHAN_VIEN ||--o| TAI_KHOAN : "MaNhanVien (UNIQUE, NULL)"
    TAI_KHOAN ||--o{ OAUTH_LIEN_KET : "MaTaiKhoan (CASCADE)"
    TAI_KHOAN ||--o{ TOKEN_XAC_THUC : "MaTaiKhoan (CASCADE)"
    TAI_KHOAN ||--o{ PHIEN_DANG_NHAP : "MaTaiKhoan (CASCADE)"
    CHI_NHANH ||--o{ THIET_BI_KIOSK : "MaChiNhanh (RESTRICT)"

    TAI_KHOAN {
        varchar MaTaiKhoan PK
        varchar Email UK
        varchar PasswordHash
        varchar VaiTro
        varchar MaHoiVien FK
        varchar MaNhanVien FK
        boolean EmailDaXacThuc
        varchar TrangThai
        timestamp NgayTao
        timestamp LanDangNhapCuoi
        timestamp NgayCapNhat
    }
    OAUTH_LIEN_KET {
        varchar MaLienKet PK
        varchar MaTaiKhoan FK
        varchar NhaCungCap
        varchar ProviderUserId
        varchar Email
        timestamp NgayLienKet
    }
    TOKEN_XAC_THUC {
        varchar MaToken PK
        varchar MaTaiKhoan FK
        varchar LoaiToken
        varchar TokenHash UK
        timestamp NgayTao
        timestamp HetHanLuc
        timestamp DaSuDungLuc
    }
    PHIEN_DANG_NHAP {
        varchar MaPhien PK
        varchar MaTaiKhoan FK
        varchar RefreshTokenHash UK
        varchar DiaChiIP
        varchar UserAgent
        timestamp NgayTao
        timestamp HetHanLuc
        timestamp ThuHoiLuc
        varchar LyDoThuHoi
    }
    THIET_BI_KIOSK {
        varchar MaThietBi PK
        varchar MaChiNhanh FK
        varchar TenThietBi
        varchar CuaKiemSoat
        varchar DeviceSecretHash
        varchar TrangThai
        timestamp NgayTao
        timestamp HoatDongCuoi
    }
```

## Vòng đời Tài khoản (`TAI_KHOAN.TrangThai`)
1. **Đăng ký mới (`Chờ xác thực`):** Gọi `sp_auth_dang_ky_hoi_vien`, `EmailDaXacThuc = FALSE`.
2. **Xác thực email (`Hoạt động`):** Gọi `sp_auth_xac_thuc_token(..., 'EMAIL_VERIFY')` -> `EmailDaXacThuc = TRUE`, `TrangThai = 'Hoạt động'`.
3. **Hoàn tất hồ sơ / Liên kết hội viên:** Tạo `HOI_VIEN` (đủ `GioiTinh`, `Email`, `CCCD`, `SDT`, `NgaySinh`, `HoTen`) hoặc đối chiếu hồ sơ quầy -> gọi `sp_auth_lien_ket_hoi_vien`.
4. **Tạm khóa (`Tạm khóa`):** `trg_auth_normalize_taikhoan` tự động thu hồi toàn bộ phiên trong `PHIEN_DANG_NHAP`.
5. **Xóa / Lưu trữ:** Nếu xóa `HOI_VIEN`/`NHAN_VIEN`, `TAI_KHOAN` giữ `ON DELETE SET NULL`; xóa `TAI_KHOAN` sẽ `CASCADE` sang `OAUTH_LIEN_KET`, `TOKEN_XAC_THUC`, `PHIEN_DANG_NHAP`.

