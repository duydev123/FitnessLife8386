# Demo Accounts & Test Entities — FitnessLife8386 Development

> **Lưu ý bảo mật:** Không lưu mật khẩu plaintext trong tài liệu hoặc Git. Mật khẩu của toàn bộ tài khoản demo và Kiosk dev được đọc từ biến môi trường `DEV_SEED_PASSWORD` (hoặc trường `devSeedPassword` trong file local `.env.dev-accounts.json` đã được gitignore).

## 1. Danh sách tài khoản đăng nhập (5 vai trò + 2 trường hợp biên)

| Vai trò | Email đăng nhập | Mã tài khoản | Liên kết hồ sơ | Chi nhánh | Trạng thái |
|---|---|---|---|---|---|
| Hội viên (`member`) | `member@example.com` | `TK_DEMO_MEMBER` | `HV0001` (Nguyễn Minh Anh) | — | `Hoạt động` (đã xác thực) |
| Lễ tân (`front_desk`) | `frontdesk@example.com` | `TK_DEMO_FRONTDESK` | `NV0001` (Phạm Thu Hà) | `CN01` | `Hoạt động` (đã xác thực) |
| Huấn luyện viên (`personal_trainer`) | `trainer@example.com` | `TK_DEMO_TRAINER` | `NV0002` (Trần Đức Huy) | `CN01` | `Hoạt động` (đã xác thực) |
| Quản lý chi nhánh (`branch_manager`) | `manager@example.com` | `TK_DEMO_MANAGER` | `NV0003` (Nguyễn Thanh Bình) | `CN01` | `Hoạt động` (đã xác thực) |
| Ban giám đốc (`headquarters`) | `admin@example.com` | `TK_DEMO_ADMIN` | `NV0004` (Lê Hoàng Minh) | `CN01` | `Hoạt động` (đã xác thực) |
| Hội viên chưa xác thực | `unverified@example.com` | `TK_DEMO_UNVERIFIED` | Chưa liên kết | — | `Chờ xác thực` |
| Hội viên bị tạm khóa | `locked@example.com` | `TK_DEMO_LOCKED` | `HV0003` | — | `Tạm khóa` |

## 2. Thiết bị Kiosk kiểm thử

- **Danh sách mã thiết bị:** `KIOSK-CN01-01` .. `KIOSK-CN12-01` (mỗi chi nhánh 1 thiết bị).
- **Endpoint xác thực Kiosk:** `POST /api/v1/auth/kiosk-login` với `maThietBi` và `deviceSecret` (mặc định bằng `DEV_SEED_PASSWORD` hoặc `DEV_KIOSK_SECRET`).

## 3. Mã hội viên & mã chi nhánh phục vụ demo

### Mã hội viên test Kiosk & Portal

- `HV0001`: Hội viên demo (`member@example.com`), có gói Gym + gói PT còn hiệu lực (`DK_DEV_0002`) và buổi PT `LH_DEV_0001` đã hoàn thành chờ đánh giá.
- `HV0002`: Hội viên có gói `Hết hạn` (`DK_DEV_0003`) — dùng để kiểm thử từ chối check-in (HTTP 422).
- `HV0011` .. `HV0015`: Đang có phiên check-in mở trong `CHECK_IN_ACTIVE` (dùng để kiểm thử check-out hoặc từ chối check-in trùng).

### Danh sách 12 chi nhánh (`CHI_NHANH`)

| Mã chi nhánh | Tên chi nhánh | Giờ mở – đóng cửa | Sức chứa |
|---|---|---|---:|
| `CN01` | FitnessLife Quận 1 — Lê Lợi | `00:00:00` – `23:59:00` | 200 |
| `CN02` | FitnessLife Quận 3 — Võ Văn Tần | `05:30:00` – `22:30:00` | 160 |
| `CN03` | FitnessLife Quận 7 — Phú Mỹ Hưng | `05:30:00` – `22:30:00` | 220 |
| `CN04` | FitnessLife Bình Thạnh — Landmark | `05:30:00` – `22:30:00` | 240 |
| `CN05` | FitnessLife Phú Nhuận — Phan Xích Long | `05:30:00` – `22:30:00` | 150 |
| `CN06` | FitnessLife Tân Bình — Cộng Hòa | `05:30:00` – `22:30:00` | 180 |
| `CN07` | FitnessLife Thủ Đức — Thảo Điền | `05:30:00` – `22:30:00` | 190 |
| `CN08` | FitnessLife Quận 10 — Sư Vạn Hạnh | `05:30:00` – `22:30:00` | 170 |
| `CN09` | FitnessLife Hoàn Kiếm — Tràng Tiền | `05:30:00` – `22:30:00` | 180 |
| `CN10` | FitnessLife Cầu Giấy — Duy Tân | `05:30:00` – `22:30:00` | 200 |
| `CN11` | FitnessLife Đống Đa — Thái Hà | `05:30:00` – `22:30:00` | 160 |
| `CN12` | FitnessLife Hải Châu — Bạch Đằng | `05:30:00` – `22:30:00` | 140 |

