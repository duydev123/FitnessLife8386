# Payment Test Matrix — PAY-01 .. PAY-25

| Mã | Kịch bản | Kết quả | Minh chứng thực tế |
|---|---|---|---|
| PAY-01 | Mua sản phẩm (`SP_02`) thành công | **PASS** | `HOA_DON` `Đã thanh toán`, `TON_KHO` giảm `120 -> 119` |
| PAY-02 | Mua gói Gym (`GOI_05`) thành công | **PASS** | `DANG_KY_GOI` `Đang hiệu lực` |
| PAY-03 | Mua gói PT (`GOI_12`) thành công | **PASS** | `SoBuoiConLai = 6` |
| PAY-04 | Mua sản phẩm + gói tập cùng hóa đơn | **PASS** | Cả `CHI_TIET_SAN_PHAM` & `CHI_TIET_DICH_VU` đều ghi nhận, `SP_03` `120 -> 119` |
| PAY-05 | Thanh toán thất bại (`FAILED`) | **PASS** | Giữ `Chưa thanh toán`, không trừ kho, giữ giỏ hàng |
| PAY-06 | Hủy thanh toán (`CANCELLED`) | **PASS** | `HOA_DON` chuyển `'Đã hủy'` qua `sp_huy_hoa_don` |
| PAY-07 | Thử lại thanh toán cùng `maHoaDon` | **PASS** | `POST /retry` + `PAID` trên cùng mã hóa đơn |
| PAY-08 | Double-click checkout (`idempotencyKey`) | **PASS** | Hai request song song trả về cùng 1 `maHoaDon` |
| PAY-09 | Duplicate callback (`PAID` 2 lần) | **PASS** | Lần 2 trả `idempotent: true`, không trừ kho lần 2 |
| PAY-10 | Sản phẩm hết hàng (`SP_BOTTLE_01`) | **PASS** | Từ chối HTTP `409 INSUFFICIENT_STOCK` |
| PAY-11 | Dịch vụ tạm ngưng (`GOI_SPA_10` tại `CN02`) | **PASS** | Từ chối HTTP `422 BRANCH_SERVICE_SUSPENDED` |
| PAY-12 | Giá frontend bị chỉnh sửa | **PASS** | Schema không nhận giá từ client; server lấy `DonGiaNiemYet` từ DB |
| PAY-13 | Truy cập hóa đơn hội viên khác | **PASS** | Từ chối HTTP `403 FORBIDDEN` |
| PAY-14 | Thanh toán hóa đơn đã hủy | **PASS** | Từ chối HTTP `409 INVOICE_ALREADY_CANCELLED` |
| PAY-15 | Hai giao dịch tranh chấp tồn kho cuối | **PASS** | 1 giao dịch `200`, 1 giao dịch `409`, `SoLuongTon >= 0` |
| PAY-16..20 | Tồn kho, gói tập, buổi PT, điểm/hạng, lịch sử | **PASS** | Xác minh trực tiếp trên `fitnesslife_dev` và `/history/invoices/:id` |
| PAY-21 | Refresh trang tại Mock Payment Gateway | **PASS** | Phiên thanh toán tải lại từ DB (`GET /store/payments/:id`) |
| PAY-22 | Browser Back sau thanh toán | **PASS** | Không cho thanh toán lại hóa đơn đã `Đã thanh toán` |
| PAY-23..24 | Responsive Checkout & Payment Result (`320..1440`) | **PASS** | `scrollWidth <= innerWidth` trên tất cả viewport |
| PAY-25 | Vô hiệu hóa Mock Payment khi `NODE_ENV=production` | **PASS** | `assertMockPaymentEnabled()` trả `403 MOCK_PAYMENT_DISABLED` |

