# Responsive Test Matrix — 6 Screens × 9 Viewports (54 Combinations)

Thực thi thực tế bằng Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`) kết nối Frontend (`http://localhost:5173`), Backend (`http://localhost:4000`) và PostgreSQL (`fitnesslife_dev`).

## 1. Ma trận kiểm tra Viewport (54/54 PASS — `ISSUES=0`)

| Screen | Viewport | Layout | Overflow (`scrollWidth <= innerWidth`) | Interaction | Visual Consistency | Result |
|---|---|---|---|---|---|---|
| Login | `320x568`, `360x800`, `390x844`, `430x932` | 1 cột gọn, form ngay đầu trang | PASS (0 overflow) | PASS (tab Đăng nhập/Đăng ký) | Stitch Cal.com | **PASS** |
| Login | `768x1024`, `1024x768`, `1280x800`, `1440x900`, `1920x1080` | 1 cột tablet / 2 cột desktop | PASS (0 overflow) | PASS | Stitch Cal.com | **PASS** |
| Kiosk | `320x568`, `360x800`, `390x844`, `430x932` | 1 cột, header wrap gọn, QR co giãn | PASS (0 overflow) | PASS | Stitch Monochrome | **PASS** |
| Kiosk | `768x1024`, `1024x768`, `1280x800`, `1440x900`, `1920x1080` | 2 cột cân đối | PASS (0 overflow) | PASS (Check-in/out `HV0001`) | Stitch Monochrome | **PASS** |
| Member Overview | `320x568`, `360x800`, `390x844`, `430x932` | Drawer mobile + KPI 1 cột + table scroll | PASS (0 overflow) | PASS (Drawer + Escape) | Stitch MemberDashboard | **PASS** |
| Member Overview | `768x1024`, `1024x768`, `1280x800`, `1440x900`, `1920x1080` | KPI 3 cột, grid 2 cột trên `lg+` | PASS (0 overflow) | PASS | Stitch MemberDashboard | **PASS** |
| Member Store | `320x568`, `360x800`, `390x844`, `430x932` | 1 cột, filter full-width, drawer 100% | PASS (0 overflow) | PASS (Checkout Modal) | Stitch MemberStore | **PASS** |
| Member Store | `768x1024`, `1024x768`, `1280x800`, `1440x900`, `1920x1080` | 2 cột tablet / 3 cột desktop | PASS (0 overflow) | PASS | Stitch MemberStore | **PASS** |
| Member PT Booking | `320x568`, `360x800`, `390x844`, `430x932` | 1 cột, calendar & slots vừa màn hình | PASS (0 overflow) | PASS (Tabs + My Apts) | Stitch MemberPTBooking | **PASS** |
| Member PT Booking | `768x1024`, `1024x768`, `1280x800`, `1440x900`, `1920x1080` | 2 cột HLV tablet / 3 cột + sticky `lg+` | PASS (0 overflow) | PASS | Stitch MemberPTBooking | **PASS** |
| Member History | `320x568`, `360x800`, `390x844`, `430x932` | KPI 1 cột, filter full-width, pagination wrap | PASS (0 overflow) | PASS (Đánh giá + Modal) | Stitch MemberHistory | **PASS** |
| Member History | `768x1024`, `1024x768`, `1280x800`, `1440x900`, `1920x1080` | KPI 3 cột, table đầy đủ cột | PASS (0 overflow) | PASS | Stitch MemberHistory | **PASS** |

## 2. Kiểm thử tương tác thực tế (6/6 PASS)

1. `Login / Register` (`320x568`): **PASS**
2. `Mobile Drawer + Escape + Focus Restoration` (`390x844`): **PASS**
3. `Store Cart Drawer -> Checkout Modal` (`390x844`): **PASS**
4. `PT Booking -> Lịch hẹn của tôi` (`390x844`): **PASS**
5. `History -> Đánh giá -> Viết đánh giá Modal` (`390x844`): **PASS**
6. `Kiosk Check-in & Check-out HV0001` (`768x1024`): **PASS**

> **Ghi chú:** Google OAuth và SMTP vẫn ở trạng thái **BLOCKED** do môi trường local chưa cấu hình `GOOGLE_CLIENT_ID` và `SMTP_HOST`.

