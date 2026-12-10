# 07 — Member Portal E2E Report

## Tổng hợp kết quả kiểm thử trình duyệt thực tế (`fitnesslife_dev`)

| Luồng | Kết quả | Bằng chứng thực tế |
|---|---|---|
| **Member Overview (`/member`)** | PASS | Hiển thị `Nguyễn Minh Anh` (`HV0001`), hạng `Platinum` (10%), chi tiêu năm cập nhật từ `30.888.300 ₫` → `31.500.300 ₫`, điểm `302` → `308`, các gói tập & PT (`6 buổi PT`), lịch hẹn sắp tới & check-in gần đây |
| **Member Store (`/member/plans`)** | PASS | Chuyển tab `Gói dịch vụ` / `Sản phẩm`, đổi chi nhánh `CN02`, thêm `BCAA Recovery 400g` (`680.000 ₫`), giỏ hàng áp dụng giảm giá Platinum `-68.000 ₫` → `612.000 ₫` |
| **Checkout → Gateway → Success** | PASS | Tạo `HD_HBX50O3B6D` (`612.000 đ`) → `Giả lập thanh toán thành công` → `/member/payment/HD_HBX50O3B6D/result?outcome=PAID` → giỏ hàng tự động xóa (`Giỏ hàng 0`) |
| **Payment Failed & Cart Persistence** | PASS | Tạo `HD_HBXYEYDCE4`, chọn `Giả lập thanh toán thất bại` → `/result?outcome=FAILED` → `Quay về giỏ hàng` giữ nguyên `Giỏ hàng 1` |
| **Invoice Detail & My Invoices** | PASS | `/member/invoices/HD_HBX50O3B6D` → `Quay lại danh sách đơn hàng` → `/member/invoices` (hiển thị `28` hóa đơn, không còn lỗi 404) |
| **PT Booking (`/member/pt-booking`)** | PASS | Chọn chi nhánh, 3 thẻ HLV (không lộ mã nhân viên), lịch tháng 12/2026 (khóa ngày quá khứ), khung giờ, tab `Lịch hẹn của tôi` (11 lịch hẹn) |
| **History & Reviews (`/member/history`)** | PASS | Chuyển mượt cả 4 tabs (`Lịch sử check-in`, `Lịch sử tập PT`, `Đánh giá`, `Lịch sử hóa đơn`) với dữ liệu thật |

