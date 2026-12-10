"""Deterministic, idempotent business data seeding for FitnessLife8386 development."""
from __future__ import annotations

import random
from datetime import date, datetime, time, timedelta

FIRST_NAMES = ["An", "Bình", "Châu", "Dũng", "Giang", "Hà", "Hải", "Huy", "Khánh", "Linh", "Minh", "Nam", "Ngọc", "Phương", "Quân", "Thảo", "Trang", "Tuấn", "Vân", "Việt"]
LAST_NAMES = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ", "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương"]
MIDDLE_NAMES = ["Văn", "Thị", "Minh", "Ngọc", "Đức", "Thanh", "Gia", "Bảo", "Quốc", "Thu"]

BRANCH_NAMES = [
    ("CN01", "FitnessLife Quận 1 — Lê Lợi", "123 Lê Lợi, Q.1, TP.HCM", 200),
    ("CN02", "FitnessLife Quận 3 — Võ Văn Tần", "45 Võ Văn Tần, Q.3, TP.HCM", 160),
    ("CN03", "FitnessLife Quận 7 — Phú Mỹ Hưng", "88 Nguyễn Văn Linh, Q.7, TP.HCM", 220),
    ("CN04", "FitnessLife Bình Thạnh — Landmark", "208 Nguyễn Hữu Cảnh, Bình Thạnh, TP.HCM", 240),
    ("CN05", "FitnessLife Phú Nhuận — Phan Xích Long", "150 Phan Xích Long, Phú Nhuận, TP.HCM", 150),
    ("CN06", "FitnessLife Tân Bình — Cộng Hòa", "312 Cộng Hòa, Tân Bình, TP.HCM", 180),
    ("CN07", "FitnessLife Thủ Đức — Thảo Điền", "56 Xuân Thủy, TP. Thủ Đức, TP.HCM", 190),
    ("CN08", "FitnessLife Quận 10 — Sư Vạn Hạnh", "712 Sư Vạn Hạnh, Q.10, TP.HCM", 170),
    ("CN09", "FitnessLife Hoàn Kiếm — Tràng Tiền", "28 Hai Bà Trưng, Hoàn Kiếm, Hà Nội", 180),
    ("CN10", "FitnessLife Cầu Giấy — Duy Tân", "90 Duy Tân, Cầu Giấy, Hà Nội", 200),
    ("CN11", "FitnessLife Đống Đa — Thái Hà", "115 Thái Hà, Đống Đa, Hà Nội", 160),
    ("CN12", "FitnessLife Hải Châu — Bạch Đằng", "64 Bạch Đằng, Hải Châu, Đà Nẵng", 140),
]

PACKAGES = [
    ("GOI_01", "Gói Gym Tiêu Chuẩn 3 tháng", "Gym", 90, 1800000, None),
    ("GOI_02", "Gói PT 1-1 Cơ bản (12 buổi)", "PT 1-1", 90, 6000000, 12),
    ("GOI_03", "Gói Phục Hồi & Spa (10 lượt)", "Spa", 60, 2500000, None),
    ("GOI_04", "Gói Gym Toàn Hệ Thống 12 tháng", "Gym", 365, 6800000, None),
    ("GOI_05", "Gói Gym Linh Hoạt 1 tháng", "Gym", 30, 750000, None),
    ("GOI_06", "Gói Gym Tiết Kiệm 6 tháng", "Gym", 180, 3400000, None),
    ("GOI_07", "Gói Yoga & Cân Bằng 3 tháng", "Yoga", 90, 2100000, None),
    ("GOI_08", "Gói Yoga & Cân Bằng 6 tháng", "Yoga", 180, 3900000, None),
    ("GOI_09", "Gói Yoga Chuyên Sâu 12 tháng", "Yoga", 365, 7200000, None),
    ("GOI_10", "Gói PT 1-1 Chuyên sâu (24 buổi)", "PT 1-1", 150, 11400000, 24),
    ("GOI_11", "Gói PT 1-1 VIP (36 buổi)", "PT 1-1", 180, 16200000, 36),
    ("GOI_12", "Gói PT 1-1 Trải Nghiệm (6 buổi)", "PT 1-1", 45, 3300000, 6),
    ("GOI_13", "Gói Spa Thư Giãn 1 tháng", "Spa", 30, 1200000, None),
    ("GOI_14", "Gói Spa Toàn Diện 6 tháng", "Spa", 180, 5400000, None),
    ("GOI_15", "Gói Gym Sinh Viên 3 tháng", "Gym", 90, 1450000, None),
    ("GOI_16", "Gói Yoga Buổi Sáng 1 tháng", "Yoga", 30, 850000, None),
]

PRODUCT_CATEGORIES = ["Thực phẩm bổ sung", "Phụ kiện", "Đồ tập", "Nước uống"]
PRODUCT_NAMES = [
    ("Whey Protein Isolate 2kg", "Thực phẩm bổ sung", 1450000),
    ("Creatine Monohydrate 300g", "Thực phẩm bổ sung", 590000),
    ("BCAA Recovery 400g", "Thực phẩm bổ sung", 680000),
    ("Pre-Workout Energy 250g", "Thực phẩm bổ sung", 720000),
    ("Casein Night Protein 1.8kg", "Thực phẩm bổ sung", 1380000),
    ("Omega-3 Fish Oil 120 viên", "Thực phẩm bổ sung", 420000),
    ("Multivitamin Thể Thao", "Thực phẩm bổ sung", 380000),
    ("Thanh Protein Bar Hộp 12", "Thực phẩm bổ sung", 540000),
    ("Bình lắc Shaker 700ml", "Phụ kiện", 180000),
    ("Dây kéo lưng Lifting Straps", "Phụ kiện", 220000),
    ("Bọc cổ tay Wrist Wraps", "Phụ kiện", 240000),
    ("Đai lưng tập tạ Da bò", "Phụ kiện", 890000),
    ("Găng tay tập gym Pro", "Phụ kiện", 310000),
    ("Thảm Yoga TPE 8mm", "Phụ kiện", 450000),
    ("Con lăn giãn cơ Foam Roller", "Phụ kiện", 390000),
    ("Dây kháng lực Mini Band", "Phụ kiện", 260000),
    ("Áo thun tập Dry-Fit Nam", "Đồ tập", 350000),
    ("Áo Bra Thể Thao Nữ", "Đồ tập", 390000),
    ("Quần Short Tập Luyện", "Đồ tập", 320000),
    ("Quần Legging Nâng Cơ", "Đồ tập", 480000),
    ("Tất thể thao cổ cao (3 đôi)", "Đồ tập", 150000),
    ("Khăn tập Microfiber cao cấp", "Đồ tập", 140000),
    ("Túi trống thể thao 35L", "Đồ tập", 620000),
    ("Mũ lưỡi trai FitnessLife", "Đồ tập", 210000),
    ("Nước điện giải Isotonic 500ml", "Nước uống", 25000),
    ("Nước suối khoáng 500ml", "Nước uống", 15000),
    ("Sinh tố Protein Chuối Yến mạch", "Nước uống", 65000),
    ("Trà xanh Matcha Không đường", "Nước uống", 45000),
    ("Cà phê đen Cold Brew", "Nước uống", 49000),
    ("Bình nước giữ nhiệt 750ml", "Phụ kiện", 290000),
]


def vn_name(rng: random.Random) -> str:
    return f"{rng.choice(LAST_NAMES)} {rng.choice(MIDDLE_NAMES)} {rng.choice(FIRST_NAMES)}"


def seed_business_data(cur, rng: random.Random, today: date, now: datetime) -> None:
    # 1. Tiers
    cur.execute(
        """
        INSERT INTO public.HANG_HOI_VIEN (MaHang, TenHang, DieuKienChiTieu, TyLeChietKhau) VALUES
          ('SILVER', 'Silver', 5000000, 0.050),
          ('GOLD', 'Gold', 15000000, 0.100),
          ('PLATINUM', 'Platinum', 30000000, 0.150)
        ON CONFLICT (MaHang) DO NOTHING
        """
    )

    # 2. 12 Branches
    for idx, (ma_cn, ten_cn, dia_chi, suc_chua) in enumerate(BRANCH_NAMES, start=1):
        gio_mo = "00:00:00" if ma_cn == "CN01" else "05:30:00"
        gio_dong = "23:59:00" if ma_cn == "CN01" else "22:30:00"
        cur.execute(
            """
            INSERT INTO public.CHI_NHANH (
                MaChiNhanh, TenChiNhanh, TrangThai, DiaChi, SoDienThoai, GioMoCua, GioDongCua, SucChua
            ) VALUES (%s, %s, 'Đang hoạt động', %s, %s, %s, %s, %s)
            ON CONFLICT (MaChiNhanh) DO UPDATE SET
                TenChiNhanh = EXCLUDED.TenChiNhanh,
                GioMoCua = EXCLUDED.GioMoCua,
                GioDongCua = EXCLUDED.GioDongCua,
                SucChua = EXCLUDED.SucChua
            """,
            (ma_cn, ten_cn, dia_chi, f"09100000{idx:02d}", gio_mo, gio_dong, suc_chua),
        )

    # 3. 16 Packages + 192 Branch-Service Associations (DEC-10)
    pkg_id_map: dict[str, str] = {}
    for ma_goi, ten_goi, loai, thoi_han, gia, buoi_pt in PACKAGES:
        cur.execute(
            """
            INSERT INTO public.GOI_DICH_VU (
                MaGoi, TenGoi, PhanLoaiDichVu, ThoiHanSuDung, DonGiaNiemYet, SoBuoiPT
            ) VALUES (%s, %s, %s, %s, %s, %s)
            ON CONFLICT DO NOTHING
            """,
            (ma_goi, ten_goi, loai, thoi_han, gia, buoi_pt),
        )
        cur.execute("SELECT MaGoi FROM public.GOI_DICH_VU WHERE TenGoi = %s", (ten_goi,))
        pkg_id_map[ma_goi] = cur.fetchone()[0]

    for ma_cn, *_ in BRANCH_NAMES:
        for logical_ma_goi, *_ in PACKAGES:
            actual_ma_goi = pkg_id_map[logical_ma_goi]
            status = "Tạm ngừng" if (ma_cn == "CN02" and logical_ma_goi == "GOI_03") or (ma_cn == "CN12" and logical_ma_goi == "GOI_14") else "Đang hoạt động"
            cur.execute(
                """
                INSERT INTO public.DICH_VU_CHI_NHANH (MaChiNhanh, MaGoi, TrangThai)
                VALUES (%s, %s, %s)
                ON CONFLICT (MaChiNhanh, MaGoi) DO UPDATE SET TrangThai = EXCLUDED.TrangThai
                """,
                (ma_cn, actual_ma_goi, status),
            )

    # 4. 30 Products + 360 Inventory rows
    prod_id_map: dict[str, str] = {}
    for idx, (ten_sp, loai_sp, gia_sp) in enumerate(PRODUCT_NAMES, start=1):
        logical_ma_sp = f"SP_{idx:02d}"
        cur.execute(
            """
            INSERT INTO public.SAN_PHAM (MaSanPham, TenSanPham, DonGiaNiemYet, LoaiSanPham)
            VALUES (%s, %s, %s, %s)
            ON CONFLICT DO NOTHING
            """,
            (logical_ma_sp, ten_sp, gia_sp, loai_sp),
        )
        cur.execute("SELECT MaSanPham FROM public.SAN_PHAM WHERE TenSanPham = %s", (ten_sp,))
        actual_ma_sp = cur.fetchone()[0]
        prod_id_map[logical_ma_sp] = actual_ma_sp
        for ma_cn, *_ in BRANCH_NAMES:
            cur.execute(
                """
                INSERT INTO public.TON_KHO (MaSanPham, MaChiNhanh, SoLuongTon, NguongCanhBao)
                VALUES (%s, %s, 120, 10)
                ON CONFLICT (MaSanPham, MaChiNhanh) DO NOTHING
                """,
                (actual_ma_sp, ma_cn),
            )

    # 5. 60 Staff + Employment History (including branch transfers)
    fixed_staff = [
        ("NV0001", "CN01", "Phạm Thu Hà", "Lễ tân", 9500000),
        ("NV0002", "CN01", "Trần Đức Huy", "HLV", 14000000),
        ("NV0003", "CN01", "Nguyễn Thanh Bình", "Quản lý chi nhánh", 24000000),
        ("NV0004", "CN01", "Lê Hoàng Minh", "Quản lý chi nhánh", 35000000),
    ]
    staff_roles_pool = (
        ["HLV"] * 23
        + ["Lễ tân"] * 11
        + ["Quản lý chi nhánh"] * 10
        + ["Nhân viên bán hàng"] * 12
    )
    trainers: list[tuple[str, str]] = [("NV0002", "CN01")]
    managers_by_branch: dict[str, str] = {"CN01": "NV0003"}
    sales_by_branch: dict[str, list[str]] = {f"CN{i:02d}": [] for i in range(1, 13)}
    sales_by_branch["CN01"].append("NV0001")

    for idx in range(1, 61):
        ma_nv = f"NV{idx:04d}"
        if idx <= 4:
            _, ma_cn, ho_ten, loai_nv, luong = fixed_staff[idx - 1]
        else:
            ma_cn = f"CN{((idx - 5) % 12) + 1:02d}"
            ho_ten = vn_name(rng)
            loai_nv = staff_roles_pool[idx - 5]
            luong = 13500000 if loai_nv == "HLV" else 22000000 if loai_nv == "Quản lý chi nhánh" else 9500000
            if loai_nv == "HLV":
                trainers.append((ma_nv, ma_cn))
            elif loai_nv == "Quản lý chi nhánh" and ma_cn not in managers_by_branch:
                managers_by_branch[ma_cn] = ma_nv
            elif loai_nv in ("Lễ tân", "Nhân viên bán hàng"):
                sales_by_branch[ma_cn].append(ma_nv)

        cur.execute(
            """
            INSERT INTO public.NHAN_VIEN (
                MaNhanVien, MaChiNhanh, HoTen, SDT, Email, CCCD, GioiTinh, NgaySinh, LoaiNhanVien, MucLuongCoBan
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (MaNhanVien) DO NOTHING
            """,
            (
                ma_nv,
                ma_cn,
                ho_ten,
                f"092000{idx:04d}",
                f"nhanvien{idx:04d}@example.com",
                f"07920000{idx:04d}",
                "Nữ" if idx % 2 == 1 else "Nam",
                date(1990 + (idx % 10), (idx % 12) + 1, (idx % 28) + 1),
                loai_nv,
                luong,
            ),
        )

        # Historical closed assignment for first 6 trainers (for transfer & commission history)
        if 5 <= idx <= 10:
            prev_cn = f"CN{((idx) % 12) + 1:02d}"
            cur.execute(
                """
                INSERT INTO public.LICH_SU_CONG_TAC (
                    MaLichSu, MaNhanVien, MaChiNhanh, NgayBatDau, NgayKetThuc, ChucVuTaiChiNhanh
                ) VALUES (%s, %s, %s, %s, %s, %s)
                ON CONFLICT (MaLichSu) DO NOTHING
                """,
                (
                    f"LSCT_OLD_{idx:04d}",
                    ma_nv,
                    prev_cn,
                    now - timedelta(days=400),
                    now - timedelta(days=181),
                    loai_nv,
                ),
            )

        cur.execute(
            """
            INSERT INTO public.LICH_SU_CONG_TAC (
                MaLichSu, MaNhanVien, MaChiNhanh, NgayBatDau, NgayKetThuc, ChucVuTaiChiNhanh
            ) VALUES (%s, %s, %s, %s, NULL, %s)
            ON CONFLICT (MaLichSu) DO NOTHING
            """,
            (f"LSCT_CUR_{idx:04d}", ma_nv, ma_cn, now - timedelta(days=180), loai_nv),
        )

    # 6. 200 Members
    for idx in range(1, 201):
        ma_hv = f"HV{idx:04d}"
        ho_ten = "Nguyễn Minh Anh" if idx == 1 else ("Lê Văn Hết Hạn" if idx == 2 else vn_name(rng))
        email = "member@example.com" if idx == 1 else f"hoivien{idx:04d}@example.com"
        cur.execute(
            """
            INSERT INTO public.HOI_VIEN (
                MaHoiVien, MaHang, HoTen, SDT, Email, CCCD, GioiTinh, NgaySinh, NgayDangKy
            ) VALUES (%s, 'SILVER', %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (MaHoiVien) DO NOTHING
            """,
            (
                ma_hv,
                ho_ten,
                f"093000{idx:04d}",
                email,
                f"07930000{idx:04d}",
                "Nữ" if idx % 2 == 1 else "Nam",
                date(1988 + (idx % 16), (idx % 12) + 1, (idx % 28) + 1),
                today - timedelta(days=60 + (idx % 120)),
            ),
        )

    # 7. 500 Invoices + 260+ DANG_KY_GOI (idempotent check on HD_DEV_0001)
    cur.execute("SELECT COUNT(*) FROM public.HOA_DON WHERE MaHoaDon LIKE 'HD_DEV_%'")
    existing_dev_invoices = cur.fetchone()[0]
    pt_registrations: list[tuple[str, str, str]] = []  # (maDangKy, maHoiVien, maChiNhanh)

    if existing_dev_invoices == 0:
        payment_methods = ["Tiền mặt", "VNPay", "Thẻ"]
        for idx in range(1, 501):
            ma_hd = f"HD_DEV_{idx:04d}"
            ma_hv = "HV0001" if idx in (1, 2) else ("HV0002" if idx == 3 else f"HV{((idx - 1) % 195) + 1:04d}")
            if idx > 3 and ma_hv == "HV0002":
                ma_hv = "HV0004"
            ma_cn = "CN01" if idx <= 3 else f"CN{((idx - 1) % 12) + 1:02d}"
            kenh = "Online" if idx % 4 == 0 else "Offline"
            if kenh == "Online":
                ma_nv = None
                pt_method = "VNPay" if idx % 2 == 0 else "Thẻ"
            else:
                candidates = sales_by_branch.get(ma_cn) or ["NV0001"]
                ma_nv = candidates[idx % len(candidates)]
                pt_method = payment_methods[idx % 3]

            ngay_lap = now - timedelta(days=(idx % 160), hours=(idx % 8))
            cur.execute(
                """
                INSERT INTO public.HOA_DON (
                    MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, NgayLap, GiamGia, KenhLap, HinhThucThanhToan
                ) VALUES (%s, %s, %s, %s, %s, 0, %s, %s)
                """,
                (ma_hd, ma_nv, ma_hv, ma_cn, ngay_lap, kenh, pt_method),
            )

            # First 260 invoices include service packages (ensuring HV0001 gets Gym + PT, HV0002 gets expired Gym)
            has_service = idx <= 260
            if has_service:
                if idx == 1:
                    logical_goi, gia_goi = "GOI_01", 1800000
                elif idx == 2:
                    logical_goi, gia_goi = "GOI_02", 6000000
                elif idx == 3:
                    logical_goi, gia_goi = "GOI_01", 1800000
                else:
                    pkg = PACKAGES[(idx - 1) % len(PACKAGES)]
                    if (ma_cn == "CN02" and pkg[0] == "GOI_03") or (ma_cn == "CN12" and pkg[0] == "GOI_14"):
                        pkg = PACKAGES[0]
                    logical_goi, gia_goi = pkg[0], pkg[4]

                ma_goi = pkg_id_map[logical_goi]
                cur.execute(
                    "INSERT INTO public.CHI_TIET_DICH_VU (MaHoaDon, MaGoi, SoLuong, DonGia) VALUES (%s, %s, 1, %s)",
                    (ma_hd, ma_goi, gia_goi),
                )
                ma_dk = f"DK_DEV_{idx:04d}"
                cur.execute(
                    """
                    INSERT INTO public.DANG_KY_GOI (
                        MaDangKy, MaHoiVien, MaGoi, MaHoaDon, NgayBatDau, NgayKetThuc, TrangThai
                    ) VALUES (%s, %s, %s, %s, %s, %s, 'Chờ thanh toán')
                    """,
                    (ma_dk, ma_hv, ma_goi, ma_hd, today, today),
                )
                if logical_goi in ("GOI_02", "GOI_10", "GOI_11", "GOI_12") and idx <= 220:
                    pt_registrations.append((ma_dk, ma_hv, ma_cn))
            else:
                sp_idx = ((idx - 1) % 28) + 1
                ma_sp = prod_id_map[f"SP_{sp_idx:02d}"]
                gia_sp = PRODUCT_NAMES[sp_idx - 1][2]
                cur.execute(
                    "INSERT INTO public.CHI_TIET_SAN_PHAM (MaHoaDon, MaSanPham, SoLuong, DonGia) VALUES (%s, %s, 1, %s)",
                    (ma_hd, ma_sp, gia_sp),
                )

            # Pay ~460 invoices via sp_thanh_toan_hoa_don; keep 441..480 unpaid; cancel 481..500 via sp_huy_hoa_don
            if idx <= 440 or idx >= 481:
                cur.execute("CALL public.sp_thanh_toan_hoa_don(%s, %s)", (ma_hd, pt_method))
                if idx >= 481:
                    cur.execute("CALL public.sp_huy_hoa_don(%s, 'Khách đổi nhu cầu', TRUE)", (ma_hd,))

    # Ensure HV0002 only has expired packages for Kiosk rejection testing
    cur.execute(
        """
        UPDATE public.DANG_KY_GOI
        SET NgayBatDau = %s, NgayKetThuc = %s, TrangThai = 'Hết hạn'
        WHERE MaHoiVien = 'HV0002'
        """,
        (today - timedelta(days=120), today - timedelta(days=30)),
    )

    # 8. 300 PT Weekly Shifts (LICH_LAM_VIEC_PT)
    cur.execute("SELECT COUNT(*) FROM public.LICH_LAM_VIEC_PT WHERE MaLichLamViec LIKE 'LLV_DEV_%'")
    if cur.fetchone()[0] == 0:
        llv_count = 0
        # NV0002 (demo trainer) works every day 07:00-21:00 at CN01
        for dow in range(2, 9):
            llv_count += 1
            cur.execute(
                """
                INSERT INTO public.LICH_LAM_VIEC_PT (
                    MaLichLamViec, MaNhanVien, MaChiNhanh, ThuTrongTuan, GioBatDau, GioKetThuc, TrangThai
                ) VALUES (%s, 'NV0002', 'CN01', %s, '07:00:00', '21:00:00', 'Đang áp dụng')
                """,
                (f"LLV_DEV_{llv_count:04d}", dow),
            )
        # Other trainers until 300 shifts
        for ma_nv, ma_cn in trainers[1:]:
            for dow in range(2, 9):
                for shift_start, shift_end in [("08:00:00", "12:00:00"), ("14:00:00", "20:00:00")]:
                    if llv_count >= 300:
                        break
                    llv_count += 1
                    cur.execute(
                        """
                        INSERT INTO public.LICH_LAM_VIEC_PT (
                            MaLichLamViec, MaNhanVien, MaChiNhanh, ThuTrongTuan, GioBatDau, GioKetThuc, TrangThai
                        ) VALUES (%s, %s, %s, %s, %s, %s, 'Đang áp dụng')
                        """,
                        (f"LLV_DEV_{llv_count:04d}", ma_nv, ma_cn, dow, shift_start, shift_end),
                    )
                if llv_count >= 300:
                    break
            if llv_count >= 300:
                break

    # 9. 200 PT Appointments (using sp_dat_lich_hen_pt + non-overlapping slots)
    cur.execute("SELECT COUNT(*) FROM public.LICH_HEN_PT WHERE MaLichHen LIKE 'LH_DEV_%'")
    if cur.fetchone()[0] == 0 and pt_registrations:
        # Ensure DK_DEV_0002 (HV0001) has enough sessions and at least 1 completed unreviewed session
        cur.execute("UPDATE public.DANG_KY_GOI SET SoBuoiConLai = 12 WHERE MaDangKy = 'DK_DEV_0002'")
        used_slots: set[tuple[str, date, int]] = set()
        lh_idx = 0

        # 1) Guaranteed completed unreviewed session for HV0001 (for Reviews UI)
        lh_idx += 1
        cur.execute(
            "CALL public.sp_dat_lich_hen_pt('LH_DEV_0001', 'HV0001', 'NV0002', 'CN01', %s, '08:00:00', '09:00:00')",
            (today,),
        )
        cur.execute("UPDATE public.LICH_HEN_PT SET TrangThai = 'Đã hoàn thành' WHERE MaLichHen = 'LH_DEV_0001'")
        used_slots.add(("NV0002", today, 8))

        # 2) Fill remaining 199 appointments across trainers & future/current days
        day_offset = 1
        while lh_idx < 200:
            for _, ma_hv, ma_cn in pt_registrations:
                if lh_idx >= 200:
                    break
                branch_trainers = [t[0] for t in trainers if t[1] == ma_cn] or ["NV0002"]
                ma_nv = branch_trainers[lh_idx % len(branch_trainers)]
                apt_date = today + timedelta(days=day_offset)
                hour = 8 + (lh_idx % 4) if ma_nv != "NV0002" else 9 + (lh_idx % 10)
                if (ma_nv, apt_date, hour) in used_slots:
                    continue
                used_slots.add((ma_nv, apt_date, hour))

                lh_idx += 1
                ma_lh = f"LH_DEV_{lh_idx:04d}"
                bat_dau = f"{hour:02d}:00:00"
                ket_thuc = f"{hour + 1:02d}:00:00"
                try:
                    cur.execute("SAVEPOINT sp_pt_apt")
                    cur.execute(
                        "CALL public.sp_dat_lich_hen_pt(%s, %s, %s, %s, %s, %s, %s)",
                        (ma_lh, ma_hv, ma_nv, ma_cn, apt_date, bat_dau, ket_thuc),
                    )
                    cur.execute("RELEASE SAVEPOINT sp_pt_apt")
                except Exception:
                    cur.execute("ROLLBACK TO SAVEPOINT sp_pt_apt")
                    lh_idx -= 1
                    continue

                if lh_idx <= 140:
                    stars = (lh_idx % 5) + 1
                    comment = f"Buổi tập rất hiệu quả, HLV hướng dẫn kỹ thuật tốt (#{lh_idx})."
                    cur.execute(
                        "UPDATE public.LICH_HEN_PT SET TrangThai = 'Đã hoàn thành', DiemDanhGia = %s, NhanXet = %s WHERE MaLichHen = %s",
                        (stars, comment, ma_lh),
                    )
                elif lh_idx <= 160:
                    cur.execute("UPDATE public.LICH_HEN_PT SET TrangThai = 'Hủy' WHERE MaLichHen = %s", (ma_lh,))
            day_offset += 1

    # 10. 5,000 Check-ins (within 2026 monthly partitions)
    cur.execute("SELECT COUNT(*) FROM public.CHECK_IN WHERE MaCheckIn LIKE 'CI_DEV_%'")
    if cur.fetchone()[0] == 0:
        for idx in range(1, 5001):
            ma_ci = f"CI_DEV_{idx:04d}"
            ma_hv = f"HV{((idx - 1) % 190) + 1:04d}"
            ma_cn = f"CN{((idx - 1) % 12) + 1:02d}"
            ts_in = now - timedelta(days=(idx % 180) + 1, hours=(idx % 10), minutes=(idx % 59))
            # Last 5 sessions for HV0011..HV0015 remain active (never HV0001)
            if idx > 4995:
                ma_hv = f"HV{11 + (idx - 4996):04d}"
                ts_in = now - timedelta(minutes=(5001 - idx) * 10)
                ts_out = None
            else:
                ts_out = ts_in + timedelta(minutes=65 + (idx % 45))
            cur.execute(
                """
                INSERT INTO public.CHECK_IN (
                    MaCheckIn, MaHoiVien, MaChiNhanh, ThoiGianVao, ThoiGianRa, CuaKiemSoat, ThietBi
                ) VALUES (%s, %s, %s, %s, %s, 'Cổng chính', %s)
                """,
                (ma_ci, ma_hv, ma_cn, ts_in, ts_out, f"KIOSK-{ma_cn}-01"),
            )

    # 11. 30 Stock Transfers via official procedures
    cur.execute("SELECT COUNT(*) FROM public.PHIEU_CHUYEN_KHO WHERE MaPhieu LIKE 'PCK_DEV_%'")
    if cur.fetchone()[0] == 0:
        for idx in range(1, 31):
            ma_pck = f"PCK_DEV_{idx:04d}"
            cn_xuat = f"CN{((idx - 1) % 12) + 1:02d}"
            cn_nhap = f"CN{(idx % 12) + 1:02d}"
            ma_nv = managers_by_branch.get(cn_xuat, "NV0003")
            ma_sp = prod_id_map[f"SP_{((idx - 1) % 20) + 1:02d}"]

            cur.execute("CALL public.sp_tao_phieu_chuyen_kho(%s, %s, %s, %s)", (ma_pck, cn_xuat, cn_nhap, ma_nv))
            cur.execute(
                "INSERT INTO public.CHI_TIET_PHIEU_CHUYEN_KHO (MaChiTietPhieu, MaPhieu, MaSanPham, SoLuong) VALUES (%s, %s, %s, 2)",
                (f"CTPCK_DEV_{idx:04d}", ma_pck, ma_sp),
            )
            if idx <= 12:
                cur.execute("CALL public.sp_xuat_phieu_chuyen_kho(%s)", (ma_pck,))
                cur.execute("CALL public.sp_nhan_phieu_chuyen_kho(%s)", (ma_pck,))
            elif idx <= 20:
                cur.execute("CALL public.sp_xuat_phieu_chuyen_kho(%s)", (ma_pck,))
            elif idx <= 25:
                cur.execute("CALL public.sp_huy_phieu_chuyen_kho(%s, FALSE)", (ma_pck,))

    # 12. Intentional low-stock & out-of-stock edge cases (DEC-09)
    cur.execute("UPDATE public.TON_KHO SET SoLuongTon = 0, NguongCanhBao = 5 WHERE MaSanPham = %s AND MaChiNhanh = 'CN01'", (prod_id_map["SP_30"],))
    cur.execute("UPDATE public.TON_KHO SET SoLuongTon = 4, NguongCanhBao = 10 WHERE MaSanPham = %s AND MaChiNhanh = 'CN01'", (prod_id_map["SP_29"],))

    # 13. Refresh Materialized Views
    cur.execute("REFRESH MATERIALIZED VIEW public.mv_thong_ke_checkin_thang")
    cur.execute("REFRESH MATERIALIZED VIEW public.mv_doanh_thu_thang_chinhanh")
