# 17 — KNOWN LIMITATIONS

| Hạng mục | Trạng thái | Mô tả & Hành động tương lai |
|---|---|---|
| Google OAuth (`A04`) | **BLOCKED (Credentials)** | Chưa có `GOOGLE_CLIENT_ID` thật; backend trả `503 OAUTH_NOT_CONFIGURED` an toàn. |
| Email SMTP (`A03`, `A05`) | **BLOCKED (SMTP ngoài)** | Chưa cấu hình `SMTP_HOST`; trả `emailServiceConfigured: false` trung thực. |
| Camera phần cứng Kiosk (`A15`) | **BLOCKED (Phần cứng)** | Đã tích hợp `jsqr`; quét trực tiếp phụ thuộc thiết bị có webcam/scanner. |
| Payment Gateway | **SIMULATED_SANDBOX** | Dùng cổng giả lập `TEST MODE` + webhook HMAC-SHA256 cho môi trường dev. |
| Extension Console Noise | **Ngoài mã nguồn** | Browser extension (như QuillBot) có thể log `toLowerCase` hoặc `chrome-extension://invalid/` trên trang `/login`. |

