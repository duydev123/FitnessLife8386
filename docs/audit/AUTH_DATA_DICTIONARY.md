# Từ điển Dữ liệu Phân hệ Xác thực (`step8_auth_schema.sql`)

## 1. `TAI_KHOAN`
| Cột | Kiểu dữ liệu | Ràng buộc & Ý nghĩa |
|---|---|---|
| `MaTaiKhoan` | `VARCHAR(25)` | `PRIMARY KEY` |
| `Email` | `VARCHAR(100)` | `NOT NULL`, `CHECK (Email = LOWER(TRIM(Email)))`, Unique index `uq_taikhoan_email_lower` |
| `PasswordHash` | `VARCHAR(255)` | `NULL` (chỉ `NULL` với tài khoản OAuth-only) |
| `VaiTro` | `VARCHAR(30)` | `NOT NULL CHECK (VaiTro IN ('member', 'front_desk', 'personal_trainer', 'branch_manager', 'headquarters'))` |
| `MaHoiVien` | `VARCHAR(15)` | `NULL UNIQUE REFERENCES HOI_VIEN(MaHoiVien) ON UPDATE CASCADE ON DELETE SET NULL` |
| `MaNhanVien` | `VARCHAR(15)` | `NULL UNIQUE REFERENCES NHAN_VIEN(MaNhanVien) ON UPDATE CASCADE ON DELETE SET NULL` |
| `EmailDaXacThuc` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` |
| `TrangThai` | `VARCHAR(20)` | `NOT NULL DEFAULT 'Chờ xác thực' CHECK (TrangThai IN ('Chờ xác thực', 'Hoạt động', 'Tạm khóa'))` |
| `NgayTao` | `TIMESTAMP` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` |
| `LanDangNhapCuoi` | `TIMESTAMP` | `NULL` |
| `NgayCapNhat` | `TIMESTAMP` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` |

## 2. `OAUTH_LIEN_KET`
| Cột | Kiểu dữ liệu | Ràng buộc & Ý nghĩa |
|---|---|---|
| `MaLienKet` | `VARCHAR(30)` | `PRIMARY KEY` |
| `MaTaiKhoan` | `VARCHAR(25)` | `NOT NULL REFERENCES TAI_KHOAN(MaTaiKhoan) ON UPDATE CASCADE ON DELETE CASCADE` |
| `NhaCungCap` | `VARCHAR(20)` | `NOT NULL CHECK (NhaCungCap IN ('google'))` |
| `ProviderUserId` | `VARCHAR(128)` | `NOT NULL`, `UNIQUE (NhaCungCap, ProviderUserId)` |
| `Email` | `VARCHAR(100)` | `NOT NULL`, chuẩn hóa lowercase |
| `NgayLienKet` | `TIMESTAMP` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` |

## 3. `TOKEN_XAC_THUC`
| Cột | Kiểu dữ liệu | Ràng buộc & Ý nghĩa |
|---|---|---|
| `MaToken` | `VARCHAR(36)` | `PRIMARY KEY` |
| `MaTaiKhoan` | `VARCHAR(25)` | `NOT NULL REFERENCES TAI_KHOAN(MaTaiKhoan) ON UPDATE CASCADE ON DELETE CASCADE` |
| `LoaiToken` | `VARCHAR(30)` | `NOT NULL CHECK (LoaiToken IN ('EMAIL_VERIFY', 'PASSWORD_RESET'))` |
| `TokenHash` | `VARCHAR(255)` | `NOT NULL UNIQUE` |
| `NgayTao` | `TIMESTAMP` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` |
| `HetHanLuc` | `TIMESTAMP` | `NOT NULL CHECK (HetHanLuc > NgayTao)` |
| `DaSuDungLuc` | `TIMESTAMP` | `NULL CHECK (DaSuDungLuc IS NULL OR DaSuDungLuc >= NgayTao)` |

## 4. `PHIEN_DANG_NHAP`
| Cột | Kiểu dữ liệu | Ràng buộc & Ý nghĩa |
|---|---|---|
| `MaPhien` | `VARCHAR(36)` | `PRIMARY KEY` |
| `MaTaiKhoan` | `VARCHAR(25)` | `NOT NULL REFERENCES TAI_KHOAN(MaTaiKhoan) ON UPDATE CASCADE ON DELETE CASCADE` |
| `RefreshTokenHash` | `VARCHAR(255)` | `NOT NULL UNIQUE` |
| `DiaChiIP` | `VARCHAR(45)` | `NULL` |
| `UserAgent` | `VARCHAR(255)` | `NULL` |
| `NgayTao` | `TIMESTAMP` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` |
| `HetHanLuc` | `TIMESTAMP` | `NOT NULL CHECK (HetHanLuc > NgayTao)` |
| `ThuHoiLuc` | `TIMESTAMP` | `NULL CHECK (ThuHoiLuc IS NULL OR ThuHoiLuc >= NgayTao)` |
| `LyDoThuHoi` | `VARCHAR(100)` | `NULL` |

## 5. `THIET_BI_KIOSK`
| Cột | Kiểu dữ liệu | Ràng buộc & Ý nghĩa |
|---|---|---|
| `MaThietBi` | `VARCHAR(20)` | `PRIMARY KEY` |
| `MaChiNhanh` | `VARCHAR(10)` | `NOT NULL REFERENCES CHI_NHANH(MaChiNhanh) ON UPDATE CASCADE ON DELETE RESTRICT` |
| `TenThietBi` | `VARCHAR(100)` | `NOT NULL CHECK (LENGTH(TRIM(TenThietBi)) >= 2)` |
| `CuaKiemSoat` | `VARCHAR(50)` | `NOT NULL CHECK (LENGTH(TRIM(CuaKiemSoat)) > 0)` |
| `DeviceSecretHash` | `VARCHAR(255)` | `NOT NULL` |
| `TrangThai` | `VARCHAR(20)` | `NOT NULL DEFAULT 'Hoạt động' CHECK (TrangThai IN ('Hoạt động', 'Vô hiệu hóa'))` |
| `NgayTao` | `TIMESTAMP` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` |
| `HoatDongCuoi` | `TIMESTAMP` | `NULL` |

