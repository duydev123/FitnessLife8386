# 13 — External Services Setup (Google OAuth & SMTP)

Các dịch vụ bên ngoài sau đây đang ở trạng thái **BLOCKED** do chưa có credentials thật trong môi trường phát triển:

1. **Google OAuth (`GOOGLE_CLIENT_ID`)**:
   - Tạo OAuth 2.0 Client ID (Web application) trên Google Cloud Console.
   - Thêm Authorized JavaScript origins (`http://localhost:5173` cho dev, domain thật cho prod).
   - Điền `GOOGLE_CLIENT_ID=<client-id>` vào `server/.env` (và `VITE_GOOGLE_CLIENT_ID` nếu tích hợp Google Identity Services button ở client).
   - Khi chưa cấu hình, `POST /api/v1/auth/google` trả về `503 OAUTH_NOT_CONFIGURED`.
2. **SMTP Email (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`)**:
   - Cấu hình SMTP server thật (ví dụ Gmail App Password / Resend / SendGrid SMTP) trong `server/.env` để kích hoạt gửi mail xác thực (`verify-email`) và đặt lại mật khẩu (`forgot-password`).
   - Khi chưa cấu hình, backend trả về `emailServiceConfigured: false` trung thực, không giả lập gửi mail thành công.
3. **Production Payment Webhook (`VNPAY_WEBHOOK_SECRET`)**:
   - Bắt buộc cấu hình chuỗi bí mật mạnh trong `server/.env` trước khi mở `POST /api/v1/member-portal/store/webhook`.

