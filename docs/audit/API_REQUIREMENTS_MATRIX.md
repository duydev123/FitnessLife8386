# Ma trận Yêu cầu API & Pool Kết nối PostgreSQL (Phase 2.4)

## Kiến trúc Pool Kết nối theo Role (`SEC-01` + Phase 2.4)
- **Auth Pool (`fitnesslife_auth`):** Chỉ phục vụ `/api/auth/*` và `/api/kiosk/auth`.
- **App Pool (`fitnesslife_app`):** Phục vụ `/api/checkin/*`, `/api/members/*`, `/api/memberships/*`, `/api/invoices/*`, `/api/pt/*`, `/api/inventory/*`, `/api/branches/*` (nghiệp vụ chi nhánh).
- **HQ Pool (`fitnesslife_hq`):** Chỉ phục vụ `/api/hq/*` và `/api/reports/*` (Headquarters), bắt buộc đi qua middleware Express `requireRole('headquarters')`.

| Nhóm API | Endpoint | Role JWT | DB Pool & Đối tượng PostgreSQL | Ghi chú Quan trọng |
|---|---|---|---|---|
| **Auth** | `POST /api/auth/register`, `/verify-email`, `/login`, `/refresh`, `/logout`, `/forgot-password`, `/reset-password`, `/oauth/google`, `/complete-profile` | Public / `member` | `fitnesslife_auth` -> `TAI_KHOAN`, `OAUTH_LIEN_KET`, `TOKEN_XAC_THUC`, `PHIEN_DANG_NHAP`, `sp_auth_*` | Không cấp `member` quyền đọc bảng nhân sự; liên kết `HOI_VIEN` yêu cầu `EmailDaXacThuc = TRUE` |
| **Kiosk Auth** | `POST /api/kiosk/auth` | Device | `fitnesslife_auth` -> `THIET_BI_KIOSK` | Trả JWT `role: 'kiosk'`, `branchId` cố định theo `THIET_BI_KIOSK.MaChiNhanh` |
| **Check-in / Out (`UIDEC-08`)** | `POST /api/checkin`, `POST /api/checkin/checkout`, `GET /api/checkin/occupancy/:branchId` | `kiosk`, `front_desk`, `branch_manager` | `fitnesslife_app` -> `sp_checkin`, `sp_checkout`, `CHECK_IN_ACTIVE` | `branchId` lấy từ JWT của `kiosk`/`front_desk` (không tin `branchId` từ body client) |
| **Hội viên & Bán hàng** | `GET/POST/PATCH /api/members/*`, `GET /api/memberships/*`, `POST /api/invoices`, `POST /api/invoices/:id/pay`, `POST /api/invoices/:id/cancel` | `member`, `front_desk`, `branch_manager` | `fitnesslife_app` -> `HOI_VIEN`, `HOA_DON`, `DICH_VU_CHI_NHANH`, `sp_thanh_toan_hoa_don`, `sp_huy_hoa_don` | Chỉ chấp nhận `HinhThucThanhToan IN ('Tiền mặt', 'VNPay', 'Thẻ')` (`UIDEC-01`) |
| **Kho & Dịch vụ Chi nhánh** | `GET /api/inventory/branches/:branchId`, `PATCH /api/inventory/branches/:branchId/products/:productId/threshold`, `POST /api/inventory/transfers/*`, `PATCH /api/branches/:id/services/:pkgId` | `branch_manager` | `fitnesslife_app` -> `v_ton_kho_chi_nhanh`, `sp_cap_nhat_nguong_canh_bao_ton_kho`, `sp_*_phieu_chuyen_kho`, `sp_cap_nhat_trang_thai_dich_vu_chi_nhanh` | `requireBranchScope` bắt buộc ở Express RBAC theo `branchId` JWT; `TrangThaiTonKho` dẫn xuất từ `v_ton_kho_chi_nhanh` |
| **PT & Đánh giá** | `GET/POST/DELETE /api/pt/shifts`, `GET /api/pt/available-slots`, `GET/POST/PATCH /api/pt/appointments/*` | `member`, `front_desk`, `personal_trainer`, `branch_manager` | `fitnesslife_app` -> `LICH_LAM_VIEC_PT`, `LICH_HEN_PT`, `sp_dat_lich_hen_pt` | Map `ThuTrongTuan` `2..8` (`UI-10`); đánh giá lưu tại `LICH_HEN_PT` |
| **HQ Catalog, HR & Payroll (`UIDEC-06/07`)** | `GET /api/hq/overview`, `POST/PATCH /api/hq/{branches,packages,products,tiers}`, `GET/POST /api/hq/employees/*`, `GET /api/hq/payroll` | `headquarters` | `fitnesslife_hq` -> `sp_hq_*`, `fn_tinh_hoa_hong_pt_thang`, `mv_*` | `NgayVaoLam` dẫn xuất từ `MIN(LICH_SU_CONG_TAC.NgayBatDau)`; chính sách điểm chỉ đọc (`UIDEC-04`) |
