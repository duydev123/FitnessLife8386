# Authentication Schema Proposal (Pre-Implementation)

> **Status:** PROPOSAL ONLY — No database migrations or authentication business logic have been implemented. Requires team approval before modifying `database/`.

## 1. Design Principle: Separate Auth from Domain Tables
`database/table.sql` keeps `HOI_VIEN` (member domain data) and `NHAN_VIEN` (staff HR/payroll data) clean and normalized. Rather than adding `password_hash`, OAuth IDs, or reset tokens directly onto `HOI_VIEN` and `NHAN_VIEN`, we propose a dedicated authentication schema that links to existing domain records via optional foreign keys.

This cleanly supports:
- Public member self-registration (creating or linking `HOI_VIEN`)
- Email/password authentication and Google OAuth
- Email verification, forgot password, and reset password flows
- Linking an existing walk-in member (`HOI_VIEN` created at Front Desk) to a new online login
- Internally provisioned staff accounts (`HLV`, `Lễ tân`, `Quản lý chi nhánh`, `Nhân viên bán hàng`, plus `headquarters`)
- Separately authorized Kiosk devices bound to a specific branch (`CHI_NHANH`)

---

## 2. Proposed Tables (Conceptual SQL)

### 2.1 `TAI_KHOAN` (Core Login Accounts)
| Column | Type | Constraints / Notes |
|---|---|---|
| `MaTaiKhoan` | `VARCHAR(25)` | `PRIMARY KEY` |
| `Email` | `VARCHAR(100)` | `NOT NULL UNIQUE` (lowercase normalized) |
| `PasswordHash` | `VARCHAR(255)` | `NULL` (nullable for OAuth-only accounts) |
| `VaiTro` | `VARCHAR(30)` | `NOT NULL CHECK (VaiTro IN ('member', 'front_desk', 'personal_trainer', 'branch_manager', 'headquarters'))` |
| `MaHoiVien` | `VARCHAR(15)` | `NULL UNIQUE REFERENCES HOI_VIEN(MaHoiVien) ON UPDATE CASCADE ON DELETE SET NULL` |
| `MaNhanVien` | `VARCHAR(15)` | `NULL UNIQUE REFERENCES NHAN_VIEN(MaNhanVien) ON UPDATE CASCADE ON DELETE SET NULL` |
| `EmailDaXacThuc` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` |
| `TrangThai` | `VARCHAR(20)` | `NOT NULL DEFAULT 'Hoạt động' CHECK (TrangThai IN ('Chờ xác thực', 'Hoạt động', 'Tạm khóa'))` |
| `NgayTao` | `TIMESTAMP` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` |
| `LanDangNhapCuoi` | `TIMESTAMP` | `NULL` |

**Integrity Rules:**
- `CK_TK_LienKet`: `(VaiTro = 'member' AND MaNhanVien IS NULL)` OR `(VaiTro <> 'member' AND MaHoiVien IS NULL)`
- Staff accounts (`front_desk`, `personal_trainer`, `branch_manager`, `headquarters`) are **internally provisioned** (never self-registered).

### 2.2 `OAUTH_LIEN_KET` (External OAuth Providers)
| Column | Type | Constraints / Notes |
|---|---|---|
| `MaLienKet` | `VARCHAR(30)` | `PRIMARY KEY` |
| `MaTaiKhoan` | `VARCHAR(25)` | `NOT NULL REFERENCES TAI_KHOAN(MaTaiKhoan) ON DELETE CASCADE` |
| `NhaCungCap` | `VARCHAR(20)` | `NOT NULL CHECK (NhaCungCap IN ('google'))` |
| `ProviderUserId` | `VARCHAR(128)` | `NOT NULL` (Google `sub` claim) |
| `Email` | `VARCHAR(100)` | `NOT NULL` |
| `NgayLienKet` | `TIMESTAMP` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` |
| **Unique** | — | `UNIQUE (NhaCungCap, ProviderUserId)` |

### 2.3 `TOKEN_XAC_THUC` (Email Verification & Password Reset Tokens)
| Column | Type | Constraints / Notes |
|---|---|---|
| `MaToken` | `VARCHAR(36)` | `PRIMARY KEY` |
| `MaTaiKhoan` | `VARCHAR(25)` | `NOT NULL REFERENCES TAI_KHOAN(MaTaiKhoan) ON DELETE CASCADE` |
| `LoaiToken` | `VARCHAR(30)` | `NOT NULL CHECK (LoaiToken IN ('EMAIL_VERIFY', 'PASSWORD_RESET'))` |
| `TokenHash` | `VARCHAR(255)` | `NOT NULL UNIQUE` (SHA-256 hash of one-time token) |
| `HetHanLuc` | `TIMESTAMP` | `NOT NULL` |
| `DaSuDungLuc` | `TIMESTAMP` | `NULL` |

### 2.4 `THIET_BI_KIOSK` (Separately Authorized Kiosk Devices)
| Column | Type | Constraints / Notes |
|---|---|---|
| `MaThietBi` | `VARCHAR(20)` | `PRIMARY KEY` |
| `MaChiNhanh` | `VARCHAR(10)` | `NOT NULL REFERENCES CHI_NHANH(MaChiNhanh) ON UPDATE CASCADE ON DELETE RESTRICT` |
| `TenThietBi` | `VARCHAR(100)` | `NOT NULL` |
| `CuaKiemSoat` | `VARCHAR(50)` | `NOT NULL` (maps to `CHECK_IN.CuaKiemSoat`) |
| `DeviceSecretHash` | `VARCHAR(255)` | `NOT NULL` |
| `TrangThai` | `VARCHAR(20)` | `NOT NULL DEFAULT 'Hoạt động' CHECK (TrangThai IN ('Hoạt động', 'Vô hiệu hóa'))` |
| `HoatDongCuoi` | `TIMESTAMP` | `NULL` |

---

## 3. Supported Authentication Flows (Proposed)
All member/staff/kiosk authentication flows below are surfaced in the UI through **one unified Authentication screen** (`/login`) with interactive states (`Login`, `Registration`, `Email verification`, `Forgot password`, `Reset password`, `Complete member profile`, and `Google OAuth and account linking`):

1. **Public Member Registration**: Member registers with email/password -> creates `TAI_KHOAN` (`VaiTro = 'member'`, `TrangThai = 'Chờ xác thực'`) + `HOI_VIEN` (or links if eligible) -> sends `EMAIL_VERIFY` token.
2. **Existing Member Account Linking**: Walk-in members registered at Front Desk (`HOI_VIEN` exists without `TAI_KHOAN`) can link their online account by verifying `Email` + `SDT` / `CCCD` match and completing email verification.
3. **Google OAuth**: Sign in with Google -> verifies Google ID token -> matches `OAUTH_LIEN_KET` or links verified email to `TAI_KHOAN`.
4. **Email Verification & Password Reset**: Single-use hashed tokens (`TOKEN_XAC_THUC`) with strict expiration (`HetHanLuc`) and `DaSuDungLuc` invalidation.
5. **Internally Provisioned Staff**: `headquarters` / `branch_manager` provisions `TAI_KHOAN` linked to `NHAN_VIEN` (`MaNhanVien`); staff cannot self-register.
6. **Kiosk Device Authorization**: Kiosks authenticate via `MaThietBi` + `DeviceSecretHash` (not personal user credentials) and receive a branch-scoped `role: 'kiosk'` JWT bound to `MaChiNhanh`.

