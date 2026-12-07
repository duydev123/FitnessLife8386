# Báo cáo Độ phủ Chức năng Màn hình (Phase 2.4.2)

Tài liệu này kiểm tra mức độ đáp ứng của **20 màn hình Stitch hiện có** đối với toàn bộ yêu cầu nghiệp vụ đã phê duyệt, đồng thời làm rõ các màn hình gộp trạng thái và các thành phần UI còn thiếu.

## 1. Tổng hợp Độ phủ theo 7 Phân hệ

| Phân hệ | Số màn hình Stitch | Các màn hình hiện có | Đánh giá độ phủ |
|---|---:|---|---|
| **1. Authentication** | 1 | `auth/login` | Đủ luồng: gộp **6 trạng thái** (`Login`, `Register`, `Verify OTP`, `Forgot Password`, `Reset Password`, `Complete Profile`) + Google OAuth trong 1 màn hình. |
| **2. Kiosk** | 1 | `kiosk/kiosk-checkin` | Đủ luồng: gộp **3 trạng thái** (`Đang chờ nhận diện`, `Xác nhận Check-in / Check-out`, `Không tìm thấy hội viên`). |
| **3. Member** | 4 | `member-overview`, `member-store`, `member-pt-booking`, `member-history-reviews` | Đủ 100% hành trình hội viên (hồ sơ, mua gói/sản phẩm, đặt lịch PT 4 bước, lịch sử & đánh giá PT). |
| **4. Front Desk** | 3 | `frontdesk-members`, `frontdesk-pos`, `frontdesk-pt-appointments` | Đáp ứng bán hàng POS, quản lý hội viên và đặt lịch PT; **không có** màn hình riêng `frontdesk-overview` và `frontdesk-checkin` (xem mục 2). |
| **5. Trainer (HLV)** | 3 | `trainer-shifts`, `trainer-schedule`, `trainer-reviews-stats` | Đủ 100% nghiệp vụ HLV (đăng ký ca tuần, lịch dạy cá nhân + hoàn thành/hủy buổi, thống kê & đánh giá). |
| **6. Branch Manager** | 4 | `branch-overview`, `branch-invoices`, `branch-inventory`, `branch-operations-care` | Đủ giám sát chi nhánh, hóa đơn, tồn kho/chuyển kho, chăm sóc hội viên & hiệu suất HLV. |
| **7. Headquarters** | 4 | `hq-overview`, `hq-catalog`, `hq-payroll-commission`, `hq-hr-transfers` | Đủ điều hành 12 chi nhánh, danh mục chuẩn, lương/hoa hồng PT và điều chuyển nhân sự. |

---

## 2. Giải trình Các điểm Nghi vấn về Thiếu màn hình (Task 5)

### A. Không có `frontdesk-overview` độc lập
- **Kết luận:** **Không thiếu chức năng cốt lõi**, nhưng cần xác nhận điều hướng mặc định sau khi Lễ tân đăng nhập.
- **Phân tích:** Các tác vụ hàng ngày của Lễ tân được bao phủ bởi `frontdesk-members`, `frontdesk-pos`, `frontdesk-pt-appointments`, còn số liệu check-in/mật độ chi nhánh nằm ở `branch-overview` và thiết bị `kiosk-checkin`. Sau đăng nhập role `front_desk`, route mặc định có thể trỏ thẳng về `/front-desk/pos` hoặc `/front-desk/members`.

### B. Không có `frontdesk-checkin` độc lập
- **Kết luận:** **Đã được gộp / chuyển giao về `kiosk-checkin`**, nhưng cần lưu ý trường hợp Lễ tân hỗ trợ check-in/out thủ công.
- **Phân tích:** `kiosk/kiosk-checkin` hỗ trợ đầy đủ quét QR và **nhập mã hội viên thủ công** (`Check-in / Check-out`). Nếu Lễ tân cần thao tác check-in tại máy tính quầy mà không có thiết bị Kiosk (`THIET_BI_KIOSK`), Backend cần cho phép role `front_desk` gọi `POST /checkin` / `POST /checkin/checkout` (hoặc tái sử dụng component `kiosk-checkin` trong layout Front Desk).

### C. Trạng thái Đăng ký, Quên mật khẩu & Google OAuth trong `auth/login`
- **Kết luận:** **Đã đầy đủ về mặt thiết kế UI** (không tách thành các trang riêng lẻ mà chuyển đổi mượt bằng state machine `switchAuthState(...)` trong `auth/login/index.html`).
- **Chi tiết 6 trạng thái đã xác minh:**
  1. `state-login` (`L145+`): Email/Mật khẩu + nút `Đăng nhập bằng Google` + liên kết `Quên mật khẩu`.
  2. `state-register` (`L230+`): Đăng ký tài khoản hội viên mới + `Đăng nhập bằng Google`.
  3. `state-verify-email` (`L306+`): Nhập mã OTP 6 chữ số.
  4. `state-forgot-password`: Nhập email nhận liên kết/OTP khôi phục.
  5. `state-reset-password`: Đặt mật khẩu mới.
  6. `state-complete-profile` (`L381+`): Hoàn tất hồ sơ hội viên sau OAuth/đăng ký (lưu ý `UI-07` thiếu `GioiTinh`).

### D. Trạng thái Empty, Loading, Error & Success trên 20 màn hình
- **Success & Error:** Phần lớn màn hình đã thiết kế banner cảnh báo (`role="alert"`) và toast thông báo (`showToast(...)`) kèm validation phía client (ví dụ `frontdesk-members`, `frontdesk-pos`, `branch-inventory`, `hq-catalog`).
- **Empty State:** Các bảng có dữ liệu lọc (như `branch-invoices`, `member-pt-booking`, `hq-payroll-commission`) có thông báo không tìm thấy bản ghi.
- **Loading State (Cần bổ sung ở tầng Frontend):** Các tệp Stitch là bản mẫu tĩnh dùng mảng JS cục bộ nên **chưa có skeleton loader / spinner / retry UI** khi gọi API thật và xử lý lỗi mạng (`401/403/409/500`). Đây là hạng mục triển khai bình thường ở Phase Frontend, không phải lỗi thiếu màn hình thiết kế.

### E. Hành động theo Vai trò (Role-specific Actions)
- **Kiosk:** Chỉ được check-in/check-out trong phạm vi `MaChiNhanh` của thiết bị.
- **Member:** Chỉ xem/sửa hồ sơ của chính mình, mua gói/sản phẩm, đặt/hủy/đánh giá lịch PT của chính mình.
- **Front Desk & Branch Manager:** Bị giới hạn dữ liệu theo `MaChiNhanh` công tác; chỉ `branch_manager` (hoặc cấp duyệt quy định) được hủy hóa đơn (`sp_huy_hoa_don`) và duyệt/nhận chuyển kho (`sp_*_phieu_chuyen_kho`).
- **Trainer:** Chỉ đăng ký ca, xem lịch dạy, hoàn thành/hủy buổi tập và xem đánh giá của chính mình.
- **Headquarters:** Toàn quyền xem 12 chi nhánh, quản trị danh mục, điều chuyển nhân sự và đối soát lương/hoa hồng.

