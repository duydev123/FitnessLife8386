# 07 — Kiosk QR Verification

- **`F-REV-11` (Real QR Decoding)**: Tích hợp `jsqr` vào [qrPayload.ts](file:///C:/FitnessLife/FitnessLife8386/client/src/utils/qrPayload.ts) và [KioskCheckinPage.tsx](file:///C:/FitnessLife/FitnessLife8386/client/src/pages/kiosk/KioskCheckinPage.tsx):
  - Hỗ trợ payload `HV0001`, JSON `{"maHoiVien":"HV0001"}`, URI `fitnesslife://member/HV0001`.
  - Quét frame từ `<video>` qua `<canvas>` mỗi 250ms, chống gửi lặp trong 4 giây (`lastDecodedRef`), tự động dừng `MediaStream` tracks khi đóng hoặc unmount.
  - **Phân biệt kiểm thử**: Unit test decoder (`parseMemberQrPayload`) **PASS** (`hoang_remediation.test.tsx`); kiểm thử camera vật lý chưa thực hiện do môi trường automation không có phần cứng camera.
- **`F-REV-13` (Dynamic Opening Hours)**: [KioskLayout.tsx](file:///C:/FitnessLife/FitnessLife8386/client/src/components/layout/KioskLayout.tsx) lấy `gioMoCua`–`gioDongCua` từ `checkinApi.getOccupancy(branchId)`. Trên trình duyệt `/kiosk` (`CN01`) hiển thị đúng `Giờ mở cửa: 00:00 – 23:59` từ PostgreSQL (`screenshots/kiosk_dynamic_hours.png`).

