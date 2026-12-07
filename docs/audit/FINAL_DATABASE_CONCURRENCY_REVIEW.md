# Đánh giá Tranh chấp Đồng thời Độc lập (`FINAL_DATABASE_CONCURRENCY_REVIEW.md`)

Tất cả bài kiểm thử đồng thời được chạy bằng các kết nối PostgreSQL độc lập song song (`concurrent.futures.ThreadPoolExecutor`), không mô phỏng tuần tự:

1. **Tiêu thụ Token Xác thực Đồng thời (`sp_auth_xac_thuc_token`):**
   - **Cơ chế khóa:** `SELECT ... FROM TOKEN_XAC_THUC WHERE TokenHash = ... FOR UPDATE`.
   - **Kết quả:** 2 luồng chạy song song -> 1 luồng `OK`, 1 luồng `TOKEN_ALREADY_USED` (**PASS**).
2. **Thanh toán Hóa đơn vs Cập nhật Ngưỡng Tồn kho (`DEC09_17`):**
   - **Cơ chế khóa:** `sp_thanh_toan_hoa_don` khóa `HOA_DON` -> `TON_KHO (MaSanPham ASC) FOR UPDATE`; `sp_cap_nhat_nguong_canh_bao_ton_kho` khóa dòng `TON_KHO`.
   - **Kết quả:** `SoLuongTon = 8`, `NguongCanhBao = 12`, **0 deadlock** (**PASS**).
3. **Tạm ngừng Dịch vụ vs Thanh toán Hóa đơn (`DEC10_18`):**
   - **Cơ chế khóa:** `sp_thanh_toan_hoa_don` khóa `DICH_VU_CHI_NHANH FOR SHARE (MaGoi ASC)`.
   - **Kết quả:** Nhất quán tuyệt đối (hoặc thanh toán trước khi tạm ngừng, hoặc bị từ chối `P0001`), **0 deadlock** (**PASS**).
4. **Kích hoạt lại Dịch vụ vs Đặt lịch PT (`DEC10_19`):**
   - **Cơ chế khóa:** `sp_dat_lich_hen_pt` dùng `pg_advisory_xact_lock` + `DANG_KY_GOI FOR UPDATE` + `DICH_VU_CHI_NHANH FOR SHARE`.
   - **Kết quả:** Nhất quán số dòng `LICH_HEN_PT` và kết quả trả về, **0 deadlock** (**PASS**).

