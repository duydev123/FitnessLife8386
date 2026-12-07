# Báo cáo Khoảng trống Giao diện – Cơ sở dữ liệu (Phase 2.4.2)

Tài liệu này tổng hợp toàn bộ **6 điểm lệch đã biết (`UI-01` – `UI-06`)** và **7 khoảng trống phát hiện mới (`UI-07` – `UI-13`)** khi kiểm tra 20 tệp `design/stitch/**/index.html` đối chiếu với schema PostgreSQL 16 sau Phase 2.3.2.

---

## Phần A — Điều tra 6 điểm lệch đã biết (`UI-01` đến `UI-06`)

### `UI-01` — Phương thức thanh toán (`Ví MoMo` / `Chuyển khoản`)
- **Mức độ:** Cao (`BUSINESS_DECISION_REQUIRED` / `UI_CORRECTION_REQUIRED` hoặc `DATABASE_CHANGE_REQUIRED`)
- **Bằng chứng HTML:** `design/stitch/branch-manager/branch-invoices/index.html` (`L362-L366`: `<option value="Chuyển khoản">Chuyển khoản</option>`, `<option value="Ví MoMo">Ví MoMo</option>`; `L577, L597, L744, L801`). Ngược lại, `frontdesk-pos/index.html` dùng `Tiền mặt`, `Thẻ`, `VNPay` và `member-store/index.html` dùng `VNPay QR`, `Thẻ ATM / Thẻ quốc tế`.
- **Hành vi DB hiện tại:** `HOA_DON.HinhThucThanhToan` có `CHECK (HinhThucThanhToan IN ('Tiền mặt', 'VNPay', 'Thẻ'))` (`table.sql`).
- **Hành vi nghiệp vụ kỳ vọng:** Thống nhất danh mục phương thức thanh toán giữa POS tại quầy, Cửa hàng Online và Quản lý hóa đơn chi nhánh.
- **Nguyên nhân gốc:** Màn hình `branch-invoices` được thiết kế với dữ liệu mẫu mở rộng (`Chuyển khoản`, `Ví MoMo`) không đồng bộ với `frontdesk-pos` và ràng buộc `CHECK` trong `table.sql`.
- **Giải pháp đề xuất (Ưu tiên):** **Chỉnh UI (`branch-invoices`)** về đúng 3 giá trị chuẩn `('Tiền mặt', 'VNPay', 'Thẻ')` để đồng bộ với `frontdesk-pos` và `table.sql` (không cần migration).
- **Phương án thay thế:** Mở rộng `CHECK (HinhThucThanhToan IN ('Tiền mặt', 'VNPay', 'Thẻ', 'Chuyển khoản', 'Ví MoMo'))` nếu nghiệp vụ thực sự tích hợp MoMo và chuyển khoản ngân hàng.
- **Thành viên chịu ảnh hưởng:** **Huy** (`step3_hoadon_hang.sql`, seed data), **Duỹ** (`table.sql`).
- **Tác động migration:** Không có nếu chọn phương án UI; nếu mở rộng `CHECK`, chỉ là `ALTER TABLE HOA_DON DROP/ADD CONSTRAINT` an toàn.
- **Tiêu chí nghiệm thu:** Bộ lọc và dữ liệu hóa đơn ở `branch-invoices`, `frontdesk-pos`, `member-store` khớp 100% giá trị hợp lệ trong `HOA_DON.HinhThucThanhToan`.

### `UI-02` — Trạng thái phiếu chuyển kho (`Đã duyệt` / `Hoàn tất`)
- **Mức độ:** Cao (`UI_CORRECTION_REQUIRED`)
- **Bằng chứng HTML:** `design/stitch/branch-manager/branch-inventory/index.html` (`L467-L469`: `Chờ duyệt`, `Đã duyệt`, `Hoàn tất`; `L1477`: `"ghi nhận trạng thái Đã duyệt"`).
- **Hành vi DB hiện tại:** `PHIEU_CHUYEN_KHO.TrangThai` có `CHECK (TrangThai IN ('Chờ duyệt', 'Đang chuyển', 'Hoàn thành', 'Hủy'))` (`table.sql`), chuyển trạng thái qua `sp_tao_phieu_chuyen_kho` -> `sp_xuat_phieu_chuyen_kho` (`'Đang chuyển'`) -> `sp_nhan_phieu_chuyen_kho` (`'Hoàn thành'`) / `sp_huy_phieu_chuyen_kho` (`'Hủy'`).
- **Hành vi nghiệp vụ kỳ vọng:** Khi chi nhánh xuất duyệt xuất kho, hàng chuyển sang trạng thái `'Đang chuyển'` (đã trừ `TON_KHO` chi nhánh xuất); khi chi nhánh nhập xác nhận nhận hàng, phiếu chuyển sang `'Hoàn thành'` (cộng `TON_KHO` chi nhánh nhập).
- **Nguyên nhân gốc:** Nhãn hiển thị trên Stitch dùng từ ngữ thân thiện (`Đã duyệt`, `Hoàn tất`) thay cho tên trạng thái chuẩn của DB (`Đang chuyển`, `Hoàn thành`).
- **Giải pháp đề xuất:** **Chỉnh UI / ánh xạ nhãn ở Frontend** (giữ nguyên enum DB): hiển thị hoặc map `pending -> 'Chờ duyệt'`, `approved/in_transit -> 'Đang chuyển'`, `completed -> 'Hoàn thành'`, `cancelled -> 'Hủy'`.
- **Phương án thay thế:** Không nên đổi `CHECK` DB vì làm vỡ toàn bộ `step7_inventory_procedures.sql` và dữ liệu seed.
- **Thành viên chịu ảnh hưởng:** **Duỹ** (`step7_inventory_procedures.sql`), **Huy** (`step4_seed_data.py`).
- **Tác động migration:** Không có.
- **Tiêu chí nghiệm thu:** Mọi thao tác lập, xuất, nhận, hủy phiếu trên `branch-inventory` gọi đúng 4 SP `sp_*_phieu_chuyen_kho` và hiển thị nhất quán 4 trạng thái chuẩn.

### `UI-03` — Bật/tạm ngừng dịch vụ theo từng chi nhánh
- **Mức độ:** Cao (`BUSINESS_DECISION_REQUIRED` / `DATABASE_CHANGE_REQUIRED`)
- **Bằng chứng HTML:** `design/stitch/branch-manager/branch-operations-care/index.html` (`L305`, `L418-L426`: *"Quản lý chi nhánh chỉ bật/tạm ngừng cung cấp dịch vụ tại chi nhánh, không chỉnh sửa giá hay thông tin gốc"*, `L550`, `L927-L981`).
- **Hành vi DB hiện tại:** `GOI_DICH_VU` là danh mục dùng chung toàn hệ thống; không có cột `TrangThai` trên `GOI_DICH_VU` và không có bảng cấu hình dịch vụ theo từng chi nhánh.
- **Hành vi nghiệp vụ kỳ vọng:** Quản lý chi nhánh có thể tạm ngừng bán/đặt một gói dịch vụ tại riêng chi nhánh mình (ví dụ chi nhánh bảo trì khu Spa) mà không ảnh hưởng chi nhánh khác.
- **Nguyên nhân gốc:** `table.sql` thiết kế `GOI_DICH_VU` ở mức toàn hệ thống (HQ), chưa mô hình hóa trạng thái cung cấp theo chi nhánh.
- **Giải pháp đề xuất:** Nếu đội ngũ duyệt tính năng này, bổ sung bảng mở rộng cộng thêm `DICH_VU_CHI_NHANH (MaChiNhanh, MaGoi, TrangThai CHECK ('Đang hoạt động', 'Tạm ngừng'), NgayCapNhat, NguoiCapNhat)` với mặc định nếu chưa có bản ghi là `'Đang hoạt động'`.
- **Phương án thay thế:** Nếu bỏ tính năng bật/tắt theo chi nhánh ở Phase này, ẩn/gỡ tab `Trạng thái dịch vụ` trên UI `branch-operations-care`.
- **Thành viên chịu ảnh hưởng:** **Duỹ** (`table.sql`, quyền `fitnesslife_app`), **Huy** (POS/Store kiểm tra trạng thái khi bán), **Khánh** (PT booking kiểm tra nếu tắt dịch vụ PT tại chi nhánh).
- **Tác động migration:** Cộng thêm bảng mới `DICH_VU_CHI_NHANH`, không phá vỡ dữ liệu cũ (`additive migration`).
- **Tiêu chí nghiệm thu:** Khi một gói ở trạng thái `'Tạm ngừng'` tại chi nhánh A, POS/Store/Booking tại chi nhánh A không cho chọn gói đó, nhưng hội viên đã mua trước vẫn xem được lịch sử.

### `UI-04` — Ngày vào làm của nhân viên
- **Mức độ:** Trung bình (`SUPPORTED_BY_QUERY`)
- **Bằng chứng HTML:** `design/stitch/headquarters/hq-hr-transfers/index.html` (`L399`: `<th>Ngày vào làm</th>`).
- **Hành vi DB hiện tại:** `NHAN_VIEN` không có cột `NgayVaoLam`; lịch sử công tác nằm trong `LICH_SU_CONG_TAC(MaNhanVien, MaChiNhanh, NgayBatDau, NgayKetThuc, ChucVuTaiChiNhanh)`.
- **Hành vi nghiệp vụ kỳ vọng:** Hiển thị ngày nhân viên bắt đầu làm việc tại hệ thống FitnessLife.
- **Nguyên nhân gốc:** Cột hiển thị tổng hợp ở UI chưa ánh xạ sang truy vấn dẫn xuất từ `LICH_SU_CONG_TAC`.
- **Giải pháp đề xuất:** **Truy vấn dẫn xuất / View**: tính `MIN(LICH_SU_CONG_TAC.NgayBatDau)::DATE AS NgayVaoLam` (không lưu dư thừa cột `NgayVaoLam` trên `NHAN_VIEN` vì dữ liệu có thể dẫn xuất trực tiếp).
- **Phương án thay thế:** Chỉ thêm `NHAN_VIEN.NgayVaoLam` nếu có trường hợp nhân viên chưa có bản ghi `LICH_SU_CONG_TAC` (nhưng theo nghiệp vụ nhân viên luôn thuộc 1 chi nhánh).
- **Thành viên chịu ảnh hưởng:** **Hoàng** (tối ưu truy vấn/index `LICH_SU_CONG_TAC`), **Khánh** (nghiệp vụ nhân sự/PT).
- **Tác động migration:** Không có.
- **Tiêu chí nghiệm thu:** API `GET /hq/employees` trả về `ngayVaoLam` chính xác từ `MIN(NgayBatDau)` với độ trễ đạt chuẩn và không sai lệch với `LICH_SU_CONG_TAC`.

### `UI-05` — Chính sách tích điểm theo hạng hội viên
- **Mức độ:** Trung bình (`BUSINESS_DECISION_REQUIRED`)
- **Bằng chứng HTML:** `design/stitch/headquarters/hq-catalog/index.html` (`L539`: `<th>Chính sách tích điểm</th>`, `L1110`, `L1121-L1122`: `tf-points`).
- **Hành vi DB hiện tại:** `HANG_HOI_VIEN` chỉ có `(MaHang, TenHang, DieuKienChiTieu, TyLeChietKhau)`. Quy tắc tích điểm hiện nằm cứng trong trigger `fn_capnhat_diem_hang_hoivien()` (`step3_hoadon_hang.sql`): `FLOOR(ThanhTien / 100000)` cho mọi hạng.
- **Hành vi nghiệp vụ kỳ vọng:** HQ muốn xem/cấu hình quy tắc tích điểm theo hạng hoặc hiển thị quy tắc chuẩn `1 điểm / 100.000đ`.
- **Nguyên nhân gốc:** `step3_hoadon_hang.sql` hardcode công thức `100.000đ = 1 điểm`, còn UI `hq-catalog` cho phép sửa chuỗi mô tả `Chính sách tích điểm`.
- **Giải pháp đề xuất:** Quyết định một trong hai: (a) Khóa trường `Chính sách tích điểm` trên UI thành chỉ đọc (`1 điểm / 100.000đ` theo trigger hiện hành), hoặc (b) Nếu muốn hệ số tích điểm động theo hạng (ví dụ `Silver 1x`, `Gold 1.5x`, `Platinum 2x`), thêm cột `HeSoTichDiem NUMERIC(4,2) NOT NULL DEFAULT 1.0` trên `HANG_HOI_VIEN` và cập nhật `fn_capnhat_diem_hang_hoivien()`.
- **Thành viên chịu ảnh hưởng:** **Huy** (`step3_hoadon_hang.sql`, `test_step3_hoadon_hang.sql`), **Duỹ** (`table.sql`).
- **Tác động migration:** Không có nếu dùng phương án (a); cộng thêm cột có `DEFAULT 1.0` nếu dùng phương án (b).
- **Tiêu chí nghiệm thu:** Quy tắc hiển thị ở `hq-catalog` đồng nhất với logic cộng điểm trong `fn_capnhat_diem_hang_hoivien()`.

### `UI-06` — Xác thực tài khoản & Liên kết hội viên tại quầy
- **Mức độ:** Nghiêm trọng (`DATABASE_CHANGE_REQUIRED` — đã lên kế hoạch Phase 2.4.1 / DEC-07)
- **Bằng chứng HTML:** `design/stitch/auth/login/index.html` (`L186-L413`: 6 trạng thái `login`, `register`, `verify-email`, `forgot-password`, `reset-password`, `complete-profile`, cộng `Đăng nhập bằng Google`).
- **Hành vi DB hiện tại:** Chưa triển khai bảng xác thực nào trong `database/`. Chỉ có bản đề xuất `docs/AUTH_SCHEMA_PROPOSAL.md` (`TAI_KHOAN`, `OAUTH_LIEN_KET`, `TOKEN_XAC_THUC`, `THIET_BI_KIOSK`).
- **Hành vi nghiệp vụ kỳ vọng:** Hội viên tự đăng ký/Google OAuth/quên mật khẩu; nhân viên đăng nhập theo tài khoản nội bộ; Kiosk xác thực theo thiết bị; hội viên từng đăng ký tại quầy (`HOI_VIEN` chưa có `TAI_KHOAN`) có thể liên kết tài khoản trực tuyến.
- **Giải pháp đề xuất:** Triển khai `docs/AUTH_SCHEMA_PROPOSAL.md` (DEC-07) trong Phase 2.4.1, đồng thời bổ sung quy trình backend liên kết `HOI_VIEN` theo `Email` + `SDT`/`CCCD` đã xác thực.
- **Thành viên chịu ảnh hưởng:** **Duỹ** (DDL auth schema & phân quyền), **Hoàng** (tích hợp backend & benchmark login/kiosk).
- **Tác động migration:** Bổ sung 4 bảng auth độc lập (`additive migration`), không sửa cột nhạy cảm của `HOI_VIEN`/`NHAN_VIEN`.
- **Tiêu chí nghiệm thu:** Toàn bộ 6 trạng thái của `auth/login` và xác thực Kiosk chạy thông qua DB mới với kiểm tra ràng buộc `CK_TK_LienKet`.

---

## Phần B — Các khoảng trống phát hiện thêm (`UI-07` đến `UI-13`)

### `UI-07` — Thiếu `GioiTinh` và `Email` bắt buộc ở 3 form tạo/hoàn tất hồ sơ hội viên [Nghiêm trọng]
- **Bằng chứng HTML:**
  - `design/stitch/auth/login/index.html` (`L381-L409`, `state-complete-profile`): chỉ có `Họ và tên`, `Email`, `Số điện thoại`, `Ngày sinh`, `Số CCCD` — **thiếu `Giới tính`**.
  - `design/stitch/frontdesk/frontdesk-members/index.html` (`L414-L430`, `register-member-dialog`): chỉ có `Họ tên`, `Ngày sinh`, `SĐT`, `CCCD` — **thiếu `Giới tính` và `Email`**.
  - `design/stitch/frontdesk/frontdesk-pos/index.html` (`L425-L440`, `quick-register-dialog`): chỉ có `Họ tên`, `Ngày sinh`, `SĐT`, `CCCD` — **thiếu `Giới tính` và `Email`**.
- **Ràng buộc DB:** `HOI_VIEN.GioiTinh` là `VARCHAR(5) NOT NULL CHECK (GioiTinh IN ('Nam', 'Nữ'))` và `HOI_VIEN.Email` là `VARCHAR(100) NOT NULL CHECK (Email ~* ...)`. Nếu gọi `INSERT INTO HOI_VIEN` từ 3 form này, PostgreSQL sẽ **từ chối giao dịch với lỗi `NOT NULL violation`**.
- **Giải pháp đề xuất (`UI_CORRECTION_REQUIRED`):** Bổ sung trường chọn `Giới tính` (`Nam`/`Nữ`) vào cả 3 form, và bổ sung `Email` vào `register-member-dialog` & `quick-register-dialog` (hoặc xin duyệt cho phép `HOI_VIEN.Email NULL` nếu khách vãng lai tại quầy không có email).

### `UI-08` — Role `fitnesslife_app` bị chặn quyền ghi trên 6 bảng quản trị HQ (`step7_security_hardening.sql`) [Nghiêm trọng]
- **Bằng chứng DB:** Trong `database/step7_security_hardening.sql`, role `fitnesslife_app` chỉ được cấp `SELECT` (không có `INSERT`, `UPDATE`, `DELETE`) trên `CHI_NHANH`, `GOI_DICH_VU`, `SAN_PHAM`, `HANG_HOI_VIEN`, `NHAN_VIEN`, `LICH_SU_CONG_TAC`.
- **Bằng chứng UI:** `hq-catalog` thực hiện CRUD trên `CHI_NHANH`, `GOI_DICH_VU`, `SAN_PHAM`, `HANG_HOI_VIEN`; `hq-hr-transfers` tạo/sửa nhân viên và điều chuyển (`NHAN_VIEN`, `LICH_SU_CONG_TAC`).
- **Giải pháp đề xuất (`DATABASE_CHANGE_REQUIRED`):** Không cấp DML thô bừa bãi cho `fitnesslife_app`; thay vào đó tạo các Stored Procedure `SECURITY DEFINER` cho nghiệp vụ HQ (ví dụ `sp_hq_dieu_chuyen_nhan_vien`, `sp_hq_cap_nhat_danh_muc`) hoặc tách riêng DB role `fitnesslife_hq_admin` cho kết nối quản trị.

### `UI-09` — Ngưỡng cảnh báo tồn kho cấu hình (`branch-inventory`) [Thấp]
- **Bằng chứng HTML:** `design/stitch/branch-manager/branch-inventory/index.html` (`L288-L292`, `L1111-L1112`: `"Ngưỡng cảnh báo cấu hình: Dưới ${LOW_STOCK_THRESHOLD} đơn vị sản phẩm"`).
- **Hành vi DB:** `TON_KHO` chỉ có `(MaSanPham, MaChiNhanh, SoLuongTon)`, không có cột ngưỡng cảnh báo.
- **Giải pháp đề xuất (`BACKEND_ONLY` ưu tiên):** Dùng hằng số cấu hình ở Backend (ví dụ `LOW_STOCK_THRESHOLD = 10`); chỉ thêm cột `SAN_PHAM.NguongCanhBao` nếu HQ yêu cầu ngưỡng riêng theo từng SKU.

### `UI-10` — Mã thứ trong tuần của ca làm việc PT (`trainer-shifts`) [Trung bình]
- **Bằng chứng HTML:** `design/stitch/trainer/trainer-shifts/index.html` (`L425, L501`: `<option value="7">Chủ Nhật</option>`).
- **Ràng buộc DB:** `LICH_LAM_VIEC_PT.ThuTrongTuan` quy định `CHECK (ThuTrongTuan BETWEEN 2 AND 8)` (`2` = Thứ 2 … `8` = Chủ Nhật).
- **Giải pháp đề xuất (`UI_CORRECTION_REQUIRED`):** Sửa value trên UI `trainer-shifts` sang `2..8` (hoặc ánh xạ chuẩn hóa ở tầng API), đồng thời bổ sung kiểm tra chồng ca trong cùng thứ của một PT tại Backend/DB.

### `UI-11` — Biểu đồ theo giờ/ngày & làm mới Materialized View (`branch-overview`, `hq-overview`) [Trung bình]
- **Bằng chứng HTML:** `branch-overview` hiển thị mật độ hội viên theo từng giờ trong ngày so với `SucChua` và doanh thu theo ngày; `hq-overview` so sánh 12 chi nhánh.
- **Hành vi DB:** `mv_thong_ke_checkin_thang` và `mv_doanh_thu_thang_chinhanh` chỉ tổng hợp **theo tháng**.
- **Giải pháp đề xuất (`SUPPORTED_BY_QUERY` + `BACKEND_ONLY`):** Dùng truy vấn dẫn xuất trực tiếp trên `CHECK_IN` (tận dụng partition theo tháng) và `HOA_DON` cho biểu đồ ngày/giờ; lên lịch `REFRESH MATERIALIZED VIEW CONCURRENTLY` cho báo cáo tháng ở `hq-overview`.

### `UI-12` — Quy trình đối soát lương & bảng lương (`hq-payroll-commission`) [Trung bình]
- **Bằng chứng HTML:** `design/stitch/headquarters/hq-payroll-commission/index.html` có tab `Tổng hợp lương`, `Chi tiết hoa hồng PT`, `Phân bổ theo chi nhánh`, modal xác nhận đối soát và xuất báo cáo.
- **Hành vi DB:** `fn_tinh_hoa_hong_pt_thang(p_Thang, p_Nam, p_DonGiaHoaHong DEFAULT 50000)` chỉ tính toán động (read-only), chưa có bảng lưu lịch sử chốt lương/trạng thái đối soát (`BANG_LUONG`).
- **Giải pháp đề xuất (`BUSINESS_DECISION_REQUIRED`):** Giai đoạn đầu tính toán động từ `NHAN_VIEN.MucLuongCoBan` + `fn_tinh_hoa_hong_pt_thang` (xuất CSV/Excel); nếu cần khóa sổ và lưu trạng thái `Đã đối soát`, bổ sung bảng `CHOT_LUONG_THANG` ở Phase sau.

### `UI-13` — Nhãn phân loại `'PT'` trên UI so với `'PT 1-1'` trong DB (`member-store`, `hq-catalog`) [Thấp]
- **Bằng chứng HTML:** `member-store/index.html` (`L356`) và `hq-catalog/index.html` (`L630`) dùng `category: 'PT'` để lọc gói PT.
- **Ràng buộc DB:** `GOI_DICH_VU.PhanLoaiDichVu` quy định `CHECK (PhanLoaiDichVu IN ('Gym', 'Yoga', 'PT 1-1', 'Spa'))`.
- **Giải pháp đề xuất (`UI_CORRECTION_REQUIRED` / `BACKEND_ONLY`):** Dùng đúng giá trị `'PT 1-1'` ở API payload/filter trong khi vẫn có thể giữ nhãn hiển thị ngắn gọn `"PT"` trên nút lọc.

