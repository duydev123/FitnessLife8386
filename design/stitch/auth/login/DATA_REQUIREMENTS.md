# Data Requirements — Đăng nhập — FitnessLife

- **Expected APIs:** `POST /api/v1/auth/login, /register, /verify-email, /forgot-password, /reset-password, /oauth/google, /profile`
- **Related DB Tables / Functions:** `HOI_VIEN, NHAN_VIEN + proposed TAI_KHOAN, OAUTH_LIEN_KET, TOKEN_XAC_THUC (Phase 2.4)`

## Form Labels Observed
- `Tên đăng nhập hoặc email`
- `Ghi nhớ đăng nhập`
- `Họ và tên`
- `Email`
- `Số điện thoại`
- `Tôi đồng ý với Điều khoản sử dụng và Chính sách bảo mật dành cho hội viên FitnessLife.`
- `Mã xác thực OTP`
- `Email tài khoản`
- `Mã xác thực`
- `Họ và tên`
- `Email Đã xác thực`
- `Số điện thoại`
- `Ngày sinh`
- `Số CCCD`

## Input Controls Observed
- `text` (placeholder: `Nhập tên đăng nhập hoặc email`, value: ``)
- `password` (placeholder: `Nhập mật khẩu`, value: ``)
- `checkbox` (placeholder: ``, value: ``)
- `text` (placeholder: `Nguyễn Văn An`, value: ``)
- `email` (placeholder: `name@example.com`, value: ``)
- `tel` (placeholder: `0901234567`, value: ``)
- `password` (placeholder: `Tối thiểu 8 ký tự`, value: ``)
- `password` (placeholder: `Nhập lại mật khẩu`, value: ``)
- `checkbox` (placeholder: ``, value: ``)
- `text` (placeholder: `000000`, value: ``)
- `email` (placeholder: `Nhập email đã đăng ký`, value: ``)
- `text` (placeholder: `Nhập mã 6 chữ số`, value: ``)
- `password` (placeholder: `Tối thiểu 8 ký tự`, value: ``)
- `password` (placeholder: `Nhập lại mật khẩu mới`, value: ``)
- `text` (placeholder: `Nguyễn Văn An`, value: ``)
- `email` (placeholder: ``, value: `member@gmail.com`)
- `tel` (placeholder: `0901234567`, value: ``)
- `date` (placeholder: ``, value: ``)
- `text` (placeholder: `12 chữ số căn cước công dân`, value: ``)

## Dropdown / Filter Controls Observed
- (none)
