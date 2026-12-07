#!/usr/bin/env python3
"""
FitLife Hub - Database Seed Script (step4_seed_data.py)
Generates realistic large-scale data for all 17 tables in database/table.sql
and loads into PostgreSQL 16 via COPY FROM STDIN.

Cách cấu hình kết nối linh hoạt cho các thành viên:
  1. Qua biến môi trường: PGHOST, PGPORT, PGDATABASE, PGUSER, PGPASSWORD
  2. Hoặc qua tham số dòng lệnh:
     python step4_seed_data.py --host localhost --port 5432 --dbname fitnesslifehub --user postgres --password <mat_khau>
"""
import argparse
import csv
import getpass
import io
import os
import random
from datetime import date, datetime, time, timedelta

import psycopg2
from faker import Faker

fake = Faker('vi_VN')
Faker.seed(42)
random.seed(42)

TODAY = date.today()
NOW = datetime.now().replace(microsecond=0)
CURRENT_YEAR = TODAY.year


def get_db_config():
    """Đọc cấu hình DB từ CLI args -> biến môi trường -> hỏi mật khẩu nếu chưa có."""
    parser = argparse.ArgumentParser(description='Seed dữ liệu lớn cho FitLife Hub (PostgreSQL 16)')
    parser.add_argument('--host', default=os.environ.get('PGHOST', 'localhost'))
    parser.add_argument('--port', type=int, default=int(os.environ.get('PGPORT', '5432')))
    parser.add_argument('--dbname', default=os.environ.get('PGDATABASE', 'fitnesslifehub'))
    parser.add_argument('--user', default=os.environ.get('PGUSER', 'postgres'))
    parser.add_argument('--password', default=os.environ.get('PGPASSWORD'))
    args = parser.parse_args()

    password = args.password
    if password is None:
        password = getpass.getpass(f"Nhập mật khẩu PostgreSQL cho user '{args.user}' (Enter nếu dùng mặc định): ")
        if password == '':
            password = os.environ.get('PGPASSWORD', '12345678')

    return {
        'host': args.host,
        'port': args.port,
        'dbname': args.dbname,
        'user': args.user,
        'password': password,
    }


def bulk_insert(conn, table_name, columns, rows, chunk_size=25000):
    """Use PostgreSQL COPY FROM STDIN in chunks for low-memory, high-speed bulk insert."""
    if not rows:
        return
    cols_str = ','.join(columns)
    for start in range(0, len(rows), chunk_size):
        buf = io.StringIO()
        writer = csv.writer(buf, lineterminator='\n')
        for row in rows[start:start + chunk_size]:
            writer.writerow(['' if v is None else v for v in row])
        buf.seek(0)
        with conn.cursor() as cur:
            cur.copy_expert(
                f"COPY {table_name} ({cols_str}) FROM STDIN WITH (FORMAT csv, NULL '')",
                buf,
            )
        buf.close()
    conn.commit()


def gen_unique_phone(used_phones):
    prefixes = ['090', '091', '093', '094', '096', '097', '098', '086', '083', '084', '085', '032', '033', '034', '035', '070', '079']
    while True:
        p = random.choice(prefixes) + ''.join(str(random.randint(0, 9)) for _ in range(7))
        if p not in used_phones:
            used_phones.add(p)
            return p


def gen_unique_cccd(used_cccds):
    while True:
        c = '0' + ''.join(str(random.randint(0, 9)) for _ in range(11))
        if c not in used_cccds:
            used_cccds.add(c)
            return c


def generate_all_data(conn):
    with conn.cursor() as cur:
        cur.execute("""
            TRUNCATE TABLE
                CHECK_IN, LICH_HEN_PT, LICH_LAM_VIEC_PT, DANG_KY_GOI,
                CHI_TIET_DICH_VU, CHI_TIET_SAN_PHAM, HOA_DON,
                CHI_TIET_PHIEU_CHUYEN_KHO, PHIEU_CHUYEN_KHO, TON_KHO,
                SAN_PHAM, GOI_DICH_VU, LICH_SU_CONG_TAC, NHAN_VIEN,
                HOI_VIEN, CHI_NHANH, HANG_HOI_VIEN
            RESTART IDENTITY CASCADE;
        """)
    conn.commit()

    used_phones_nv = set()
    used_cccds_nv = set()
    used_phones_cn = set()

    # 1. HANG_HOI_VIEN (3 rows, TyLeChietKhau trong [0, 1])
    hang_rows = [
        ('SILVER', 'Silver', 0, 0.050),
        ('GOLD', 'Gold', 15000000, 0.100),
        ('PLATINUM', 'Platinum', 30000000, 0.150),
    ]
    bulk_insert(conn, 'HANG_HOI_VIEN', ['MaHang', 'TenHang', 'DieuKienChiTieu', 'TyLeChietKhau'], hang_rows)
    print("Generating HANG_HOI_VIEN... done (3 rows)")

    # 2. CHI_NHANH (12 rows, TrangThai IN ('Đang hoạt động', 'Tạm dừng', 'Đóng cửa'))
    branch_names = [
        'FitLife Quận 1', 'FitLife Quận 2', 'FitLife Quận 3', 'FitLife Quận 4',
        'FitLife Quận 5', 'FitLife Quận 7', 'FitLife Quận 10', 'FitLife Phú Nhuận',
        'FitLife Tân Bình', 'FitLife Bình Thạnh', 'FitLife Gò Vấp', 'FitLife Thủ Đức',
    ]
    chinhanh_rows = []
    for i, bname in enumerate(branch_names, start=1):
        ma_cn = f"CN{i:02d}"
        sdt = gen_unique_phone(used_phones_cn)
        chinhanh_rows.append((
            ma_cn, bname, 'Đang hoạt động',
            f"{random.randint(10, 500)} Đường số {i}, TP.HCM",
            sdt, '06:00:00', '22:00:00',
        ))
    bulk_insert(conn, 'CHI_NHANH', ['MaChiNhanh', 'TenChiNhanh', 'TrangThai', 'DiaChi', 'SoDienThoai', 'GioMoCua', 'GioDongCua'], chinhanh_rows)
    print(f"Generating CHI_NHANH... done ({len(chinhanh_rows)} rows)")

    # 3. GOI_DICH_VU (16 rows)
    with conn.cursor() as cur:
        cur.execute("""
            SELECT COUNT(*) FROM information_schema.columns
            WHERE table_name = 'goi_dich_vu' AND column_name = 'sobuoipt';
        """)
        has_pt_cols = cur.fetchone()[0] > 0
        cur.execute("""
            SELECT COUNT(*) FROM information_schema.columns
            WHERE table_name = 'lich_hen_pt' AND column_name = 'madangky';
        """)
        has_lhpt_madangky = cur.fetchone()[0] > 0

    goi_specs_full = [
        ('GDV01', 'Gym Cơ Bản 1 Tháng', 'Gym', 30, 500000, None),
        ('GDV02', 'Gym Tiêu Chuẩn 3 Tháng', 'Gym', 90, 1350000, None),
        ('GDV03', 'Gym Nâng Cao 6 Tháng', 'Gym', 180, 2500000, None),
        ('GDV04', 'Gym VIP 12 Tháng', 'Gym', 365, 4500000, None),
        ('GDV05', 'Yoga Thư Giãn 1 Tháng', 'Yoga', 30, 700000, None),
        ('GDV06', 'Yoga Chuyên Sâu 3 Tháng', 'Yoga', 90, 1900000, None),
        ('GDV07', 'Yoga Cân Bằng 6 Tháng', 'Yoga', 180, 3500000, None),
        ('GDV08', 'Yoga Master 12 Tháng', 'Yoga', 365, 6500000, None),
        ('GDV09', 'PT 1-1 Khởi Đầu 1 Tháng', 'PT 1-1', 30, 4000000, 10),
        ('GDV10', 'PT 1-1 Tăng Cơ 3 Tháng', 'PT 1-1', 90, 11000000, 24),
        ('GDV11', 'PT 1-1 Đốt Mỡ 6 Tháng', 'PT 1-1', 180, 20000000, 48),
        ('GDV12', 'PT 1-1 Toàn Diện 12 Tháng', 'PT 1-1', 365, 36000000, 96),
        ('GDV13', 'Spa Vé Lẻ Phục Hồi', 'Spa', None, 450000, None),
        ('GDV14', 'Spa Thư Giãn 1 Tháng', 'Spa', 30, 1800000, None),
        ('GDV15', 'Spa Chăm Sóc 3 Tháng', 'Spa', 90, 4800000, None),
        ('GDV16', 'Spa Cao Cấp 6 Tháng', 'Spa', 180, 8800000, None),
    ]
    goi_dict = {g[0]: {'thoihan': g[3], 'gia': g[4], 'sobuoi': g[5]} for g in goi_specs_full}
    if has_pt_cols:
        bulk_insert(conn, 'GOI_DICH_VU', ['MaGoi', 'TenGoi', 'PhanLoaiDichVu', 'ThoiHanSuDung', 'DonGiaNiemYet', 'SoBuoiPT'], goi_specs_full)
    else:
        goi_specs = [g[:5] for g in goi_specs_full]
        bulk_insert(conn, 'GOI_DICH_VU', ['MaGoi', 'TenGoi', 'PhanLoaiDichVu', 'ThoiHanSuDung', 'DonGiaNiemYet'], goi_specs)
    print(f"Generating GOI_DICH_VU... done ({len(goi_specs_full)} rows)")

    # 4. SAN_PHAM (20 rows)
    sp_specs = [
        ('SP01', 'Whey Protein Isolate 2.2kg', 'Thực phẩm bổ sung', 1850000),
        ('SP02', 'BCAA Energy 30 Servings', 'Thực phẩm bổ sung', 650000),
        ('SP03', 'Creatine Monohydrate 500g', 'Thực phẩm bổ sung', 550000),
        ('SP04', 'Pre-Workout C4 60 Servings', 'Thực phẩm bổ sung', 890000),
        ('SP05', 'Mass Gainer 5.4kg', 'Thực phẩm bổ sung', 1650000),
        ('SP06', 'Găng Tay Tập Gym Da Thật', 'Phụ kiện', 320000),
        ('SP07', 'Đai Lưng Tập Tạ Chuyên Nghiệp', 'Phụ kiện', 680000),
        ('SP08', 'Bình Lắc Shaker 700ml', 'Phụ kiện', 150000),
        ('SP09', 'Dây Kéo Lưng Lifting Straps', 'Phụ kiện', 210000),
        ('SP10', 'Thảm Tập Yoga TPE 8mm', 'Phụ kiện', 420000),
        ('SP11', 'Áo Thun Thể Thao Dry-Fit', 'Đồ tập', 290000),
        ('SP12', 'Quần Short Tập Gym Co Giãn', 'Đồ tập', 310000),
        ('SP13', 'Bộ Đồ Tập Yoga Nữ Cao Cấp', 'Đồ tập', 580000),
        ('SP14', 'Vớ Thể Thao Chống Trượt', 'Đồ tập', 95000),
        ('SP15', 'Áo Khoác Gió Thể Thao', 'Đồ tập', 620000),
        ('SP16', 'Nước Khoáng Điện Giải 500ml', 'Nước uống', 25000),
        ('SP17', 'Nước Tăng Lực Không Đường', 'Nước uống', 35000),
        ('SP18', 'Protein Shake Pha Sẵn 330ml', 'Nước uống', 65000),
        ('SP19', 'Trà Xanh Matcha Ít Đường', 'Nước uống', 40000),
        ('SP20', 'Nước Dừa Tươi Đóng Chai', 'Nước uống', 30000),
    ]
    sp_rows = [(s[0], s[1], s[3], s[2]) for s in sp_specs]
    sp_dict = {s[0]: s[3] for s in sp_specs}
    bulk_insert(conn, 'SAN_PHAM', ['MaSanPham', 'TenSanPham', 'DonGiaNiemYet', 'LoaiSanPham'], sp_rows)
    print(f"Generating SAN_PHAM... done ({len(sp_rows)} rows)")

    # 5. NHAN_VIEN (300 rows)
    roles = ['HLV'] * 120 + ['Lễ tân'] * 75 + ['Quản lý chi nhánh'] * 30 + ['Nhân viên bán hàng'] * 75
    random.shuffle(roles)
    nv_rows = []
    hlv_list = []
    cashier_by_branch = {f"CN{i:02d}": [] for i in range(1, 13)}
    staff_by_branch = {f"CN{i:02d}": [] for i in range(1, 13)}
    nv_branch = {}

    for i in range(1, 301):
        ma_nv = f"NV{i:03d}"
        ma_cn = f"CN{((i - 1) % 12) + 1:02d}"
        role = roles[i - 1]
        gioi_tinh = random.choice(['Nam', 'Nữ'])
        ho_ten = fake.name_male() if gioi_tinh == 'Nam' else fake.name_female()
        ngay_sinh = TODAY - timedelta(days=random.randint(19 * 365, 45 * 365))
        luong = random.choice([8000000, 10000000, 12000000, 15000000, 20000000])
        nv_rows.append((
            ma_nv, ma_cn, ho_ten,
            gen_unique_phone(used_phones_nv),
            f"nv{i}@fitlifehub.vn",
            gen_unique_cccd(used_cccds_nv),
            gioi_tinh,
            ngay_sinh.strftime('%Y-%m-%d'),
            fake.address().replace('\n', ', '),
            role,
            luong,
        ))
        nv_branch[ma_nv] = ma_cn
        staff_by_branch[ma_cn].append(ma_nv)
        if role == 'HLV':
            hlv_list.append(ma_nv)
        elif role in ('Lễ tân', 'Nhân viên bán hàng'):
            cashier_by_branch[ma_cn].append(ma_nv)

    bulk_insert(conn, 'NHAN_VIEN', ['MaNhanVien', 'MaChiNhanh', 'HoTen', 'SDT', 'Email', 'CCCD', 'GioiTinh', 'NgaySinh', 'DiaChi', 'LoaiNhanVien', 'MucLuongCoBan'], nv_rows)
    print(f"Generating NHAN_VIEN... done ({len(nv_rows)} rows)")

    # 6. LICH_SU_CONG_TAC (~600 rows, MaLichSu VARCHAR(20))
    lsct_rows = []
    hlv_history = {}
    ls_counter = 0
    for nv in nv_rows:
        ma_nv = nv[0]
        cur_cn = nv[1]
        role = nv[9]
        n_periods = random.choice([1, 2, 2, 3])
        start = TODAY - timedelta(days=random.randint(400, 1000))
        periods = []
        for p in range(n_periods):
            ls_counter += 1
            ma_ls = f"LS{ls_counter:05d}"
            if p < n_periods - 1:
                dur = random.randint(90, 250)
                end = start + timedelta(days=dur)
                cn_p = f"CN{random.randint(1, 12):02d}"
                lsct_rows.append((ma_ls, ma_nv, cn_p, start.strftime('%Y-%m-%d 08:00:00'), end.strftime('%Y-%m-%d 17:00:00'), role))
                periods.append((cn_p, start, end))
                start = end + timedelta(days=1)
            else:
                lsct_rows.append((ma_ls, ma_nv, cur_cn, start.strftime('%Y-%m-%d 08:00:00'), None, role))
                periods.append((cur_cn, start, TODAY))
        if role == 'HLV':
            hlv_history[ma_nv] = periods

    bulk_insert(conn, 'LICH_SU_CONG_TAC', ['MaLichSu', 'MaNhanVien', 'MaChiNhanh', 'NgayBatDau', 'NgayKetThuc', 'ChucVuTaiChiNhanh'], lsct_rows)
    print(f"Generating LICH_SU_CONG_TAC... done ({len(lsct_rows)} rows)")

    # 7. HOI_VIEN (75,000 rows, GioiTinh IN ('Nam', 'Nữ'))
    NUM_HOIVIEN = 75000
    male_name_pool = [fake.name_male() for _ in range(1000)]
    female_name_pool = [fake.name_female() for _ in range(1000)]

    hv_rows = []
    hv_reg_dates = {}
    for i in range(1, NUM_HOIVIEN + 1):
        ma_hv = f"HV{i:05d}"
        gioi_tinh = random.choice(['Nam', 'Nữ'])
        ho_ten = random.choice(male_name_pool) if gioi_tinh == 'Nam' else random.choice(female_name_pool)
        ngay_sinh = TODAY - timedelta(days=random.randint(16 * 365, 55 * 365))
        ngay_dk = TODAY - timedelta(days=random.randint(1, 730))
        hv_reg_dates[ma_hv] = ngay_dk
        sdt = f"09{i:08d}"
        cccd = f"079{i:09d}"
        email = f"hv{i}@fitlifehub.vn"
        hv_rows.append((
            ma_hv, 'SILVER', ho_ten,
            sdt, email, cccd,
            gioi_tinh,
            ngay_sinh.strftime('%Y-%m-%d'),
            ngay_dk.strftime('%Y-%m-%d'),
            0, 0,
        ))
    bulk_insert(conn, 'HOI_VIEN', ['MaHoiVien', 'MaHang', 'HoTen', 'SDT', 'Email', 'CCCD', 'GioiTinh', 'NgaySinh', 'NgayDangKy', 'TongChiTieuNam', 'DiemTichLuy'], hv_rows)
    print(f"Generating HOI_VIEN... done ({len(hv_rows)} rows)")
    hv_rows.clear()

    # 8. TON_KHO (240 rows)
    tonkho_rows = []
    for sp in sp_specs:
        for b in range(1, 13):
            tonkho_rows.append((sp[0], f"CN{b:02d}", random.randint(20, 300)))
    bulk_insert(conn, 'TON_KHO', ['MaSanPham', 'MaChiNhanh', 'SoLuongTon'], tonkho_rows)
    print(f"Generating TON_KHO... done ({len(tonkho_rows)} rows)")

    # 9, 10, 11, 12. HOA_DON (80,000), CHI_TIET_SAN_PHAM (45,000), CHI_TIET_DICH_VU (75,000), DANG_KY_GOI (75,000)
    NUM_HOADON = 80000
    hoadon_rows = []
    ctsp_rows = []
    ctdv_rows = []
    dkg_rows = []

    sp_ids = [s[0] for s in sp_specs]
    goi_ids = [g[0] for g in goi_specs_full]
    payment_methods = ['Tiền mặt', 'VNPay', 'Thẻ']
    cancel_reasons = ['Khách đổi ý', 'Nhập sai thông tin', 'Hết hàng tại chi nhánh', 'Lỗi thanh toán']
    dkg_counter = 0
    pt_pkg_pool = []  # [dkg_idx, ma_dk, ma_hv, ngay_bd, ngay_kt, so_buoi_pt, used_non_cancel, completed_cnt]

    for i in range(1, NUM_HOADON + 1):
        ma_hd = f"HD{i:05d}"
        ma_hv = f"HV{random.randint(1, NUM_HOIVIEN):05d}"
        ma_cn = f"CN{random.randint(1, 12):02d}"
        kenh = 'Online' if random.random() < 0.25 else 'Offline'
        ma_nv = None if kenh == 'Online' else random.choice(cashier_by_branch[ma_cn])

        reg_d = hv_reg_dates[ma_hv]
        days_since_reg = max(0, (TODAY - reg_d).days)
        lap_date = reg_d + timedelta(days=random.randint(0, days_since_reg))
        lap_dt = datetime.combine(lap_date, time(random.randint(7, 21), random.randint(0, 59), random.randint(0, 59)))
        if lap_dt > NOW:
            lap_dt = NOW - timedelta(minutes=random.randint(1, 60))

        r_st = random.random()
        if r_st < 0.95:
            trang_thai = 'Đã thanh toán'
        elif r_st < 0.97:
            trang_thai = 'Chưa thanh toán'
        else:
            trang_thai = 'Đã hủy'

        has_dv = i <= 75000
        has_sp = (i > 75000) or (i <= 40000)

        tong_tien = 0
        if has_sp:
            ma_sp = random.choice(sp_ids)
            qty = random.randint(1, 3)
            gia = sp_dict[ma_sp]
            tong_tien += qty * gia
            ctsp_rows.append((ma_hd, ma_sp, qty, gia))

        if has_dv:
            ma_goi = random.choice(goi_ids)
            qty = 1
            gia = goi_dict[ma_goi]['gia']
            tong_tien += qty * gia
            ctdv_rows.append((ma_hd, ma_goi, qty, gia))

            thoihan = goi_dict[ma_goi]['thoihan']
            ngay_bd = lap_date
            ngay_kt = (ngay_bd + timedelta(days=thoihan)) if thoihan is not None else ngay_bd

            if trang_thai == 'Đã thanh toán':
                dk_status = 'Hết hạn' if ngay_kt < TODAY else 'Đang hiệu lực'
            elif trang_thai == 'Chưa thanh toán':
                dk_status = 'Chờ thanh toán'
            else:
                dk_status = 'Đã hủy'

            dkg_counter += 1
            ma_dk = f"DKG{dkg_counter:06d}"
            so_buoi_pt = goi_dict[ma_goi]['sobuoi']
            so_buoi_con_lai = (so_buoi_pt or 0) if dk_status in ('Đang hiệu lực', 'Hết hạn') else 0
            if has_pt_cols:
                dkg_idx = len(dkg_rows)
                dkg_rows.append([
                    ma_dk,
                    ma_hv, ma_goi, ma_hd,
                    ngay_bd.strftime('%Y-%m-%d'),
                    ngay_kt.strftime('%Y-%m-%d'),
                    dk_status,
                    so_buoi_con_lai,
                ])
                if so_buoi_pt and dk_status in ('Đang hiệu lực', 'Hết hạn'):
                    pt_pkg_pool.append([dkg_idx, ma_dk, ma_hv, ngay_bd, ngay_kt, so_buoi_pt, 0, 0])
            else:
                dkg_rows.append([
                    ma_dk,
                    ma_hv, ma_goi, ma_hd,
                    ngay_bd.strftime('%Y-%m-%d'),
                    ngay_kt.strftime('%Y-%m-%d'),
                    dk_status,
                ])

        discount_rate = random.choice([0, 0, 0.05, 0.10, 0.15])
        giam_gia = int(round(tong_tien * discount_rate))
        thanh_tien = tong_tien - giam_gia

        httt = random.choice(payment_methods)
        ngay_huy = None
        ly_do_huy = None
        if trang_thai == 'Đã hủy':
            huy_dt = lap_dt + timedelta(hours=random.randint(1, 48))
            ngay_huy = huy_dt.strftime('%Y-%m-%d %H:%M:%S')
            ly_do_huy = random.choice(cancel_reasons)

        hoadon_rows.append((
            ma_hd, ma_nv, ma_hv, ma_cn,
            lap_dt.strftime('%Y-%m-%d %H:%M:%S'),
            tong_tien, giam_gia, thanh_tien,
            kenh, httt, trang_thai, ngay_huy, ly_do_huy,
        ))

    bulk_insert(
        conn, 'HOA_DON',
        ['MaHoaDon', 'MaNhanVien', 'MaHoiVien', 'MaChiNhanh', 'NgayLap', 'TongTien', 'GiamGia', 'ThanhTien', 'KenhLap', 'HinhThucThanhToan', 'TrangThai', 'NgayHuy', 'LyDoHuy'],
        hoadon_rows,
    )
    print(f"Generating HOA_DON... done ({len(hoadon_rows)} rows)")
    hoadon_rows.clear()

    bulk_insert(conn, 'CHI_TIET_SAN_PHAM', ['MaHoaDon', 'MaSanPham', 'SoLuong', 'DonGia'], ctsp_rows)
    print(f"Generating CHI_TIET_SAN_PHAM... done ({len(ctsp_rows)} rows)")
    ctsp_rows.clear()

    bulk_insert(conn, 'CHI_TIET_DICH_VU', ['MaHoaDon', 'MaGoi', 'SoLuong', 'DonGia'], ctdv_rows)
    print(f"Generating CHI_TIET_DICH_VU... done ({len(ctdv_rows)} rows)")
    ctdv_rows.clear()

    # 14. LICH_HEN_PT (75,000 rows, bound to exact PT DANG_KY_GOI packages & synced with SoBuoiConLai)
    lhpt_rows = []
    used_pt_slots = set()
    reviews = [
        'HLV hướng dẫn rất tận tâm!',
        'Buổi tập hiệu quả, đúng kỹ thuật.',
        'Rất hài lòng với giáo án.',
        'Nhiệt tình, chuyên nghiệp.',
        'Cường độ tập vừa phải, tiến bộ rõ.',
    ]
    max_future_date = TODAY + timedelta(days=14)
    attempts = 0
    while len(lhpt_rows) < 75000 and attempts < 800000:
        attempts += 1
        if pt_pkg_pool:
            pkg = random.choice(pt_pkg_pool)
            # Ensure we never exceed SoBuoiPT non-cancelled appointments on this package
            if pkg[6] >= pkg[5]:
                continue
            _, ma_dk_ref, ma_hv, pkg_bd, pkg_kt, _, _, _ = pkg
            hi_date = min(pkg_kt, max_future_date)
            if hi_date < pkg_bd:
                continue
            ngay_tap = pkg_bd + timedelta(days=random.randint(0, (hi_date - pkg_bd).days))
            # Pick an HLV working on ngay_tap
            ma_nv = random.choice(hlv_list)
            ma_cn = None
            for cn_p, p_start, p_end in hlv_history[ma_nv]:
                if p_start <= ngay_tap <= p_end:
                    ma_cn = cn_p
                    break
            if ma_cn is None:
                continue
        else:
            pkg = None
            ma_dk_ref = None
            ma_nv = random.choice(hlv_list)
            periods = hlv_history[ma_nv]
            ma_cn, p_start, p_end = random.choice(periods)
            span = max(0, (p_end - p_start).days)
            ngay_tap = p_start + timedelta(days=random.randint(0, span))
            ma_hv = f"HV{random.randint(1, NUM_HOIVIEN):05d}"

        slot_hour = random.randint(7, 20)
        key = (ma_nv, ngay_tap, slot_hour)
        if key in used_pt_slots:
            continue
        used_pt_slots.add(key)

        bat_dau = f"{slot_hour:02d}:00:00"
        ket_thuc = f"{slot_hour + 1:02d}:00:00"
        if ngay_tap < TODAY:
            st = 'Đã hoàn thành' if random.random() < 0.90 else 'Hủy'
        else:
            st = 'Đã đặt'

        if pkg is not None:
            if st != 'Hủy':
                pkg[6] += 1
            if st == 'Đã hoàn thành':
                pkg[7] += 1
                dkg_rows[pkg[0]][7] = pkg[5] - pkg[7]

        diem = random.randint(4, 5) if st == 'Đã hoàn thành' else None
        nhan_xet = random.choice(reviews) if st == 'Đã hoàn thành' else None
        ma_lh = f"LH{len(lhpt_rows) + 1:06d}"
        if has_lhpt_madangky:
            lhpt_rows.append((
                ma_lh, ma_hv, ma_nv, ma_cn,
                ngay_tap.strftime('%Y-%m-%d'),
                bat_dau, ket_thuc, st, diem, nhan_xet, ma_dk_ref,
            ))
        else:
            lhpt_rows.append((
                ma_lh, ma_hv, ma_nv, ma_cn,
                ngay_tap.strftime('%Y-%m-%d'),
                bat_dau, ket_thuc, st, diem, nhan_xet,
            ))

    if has_pt_cols:
        bulk_insert(conn, 'DANG_KY_GOI', ['MaDangKy', 'MaHoiVien', 'MaGoi', 'MaHoaDon', 'NgayBatDau', 'NgayKetThuc', 'TrangThai', 'SoBuoiConLai'], dkg_rows)
    else:
        bulk_insert(conn, 'DANG_KY_GOI', ['MaDangKy', 'MaHoiVien', 'MaGoi', 'MaHoaDon', 'NgayBatDau', 'NgayKetThuc', 'TrangThai'], dkg_rows)
    print(f"Generating DANG_KY_GOI... done ({len(dkg_rows)} rows)")
    dkg_rows.clear()
    pt_pkg_pool.clear()

    # 13. LICH_LAM_VIEC_PT (~1,300 rows, MaLichLamViec VARCHAR(20), TrangThai IN ('Đang áp dụng', 'Ngừng áp dụng'))
    llv_rows = []
    llv_counter = 0
    for ma_nv in hlv_list:
        ma_cn = nv_branch[ma_nv]
        days = random.sample(range(2, 9), k=random.choice([5, 6]))
        for d in days:
            llv_counter += 1
            llv_rows.append((f"LLV{llv_counter:05d}", ma_nv, ma_cn, d, '07:00:00', '12:00:00', 'Đang áp dụng'))
            llv_counter += 1
            llv_rows.append((f"LLV{llv_counter:05d}", ma_nv, ma_cn, d, '14:00:00', '20:00:00', 'Đang áp dụng'))
    bulk_insert(conn, 'LICH_LAM_VIEC_PT', ['MaLichLamViec', 'MaNhanVien', 'MaChiNhanh', 'ThuTrongTuan', 'GioBatDau', 'GioKetThuc', 'TrangThai'], llv_rows)
    print(f"Generating LICH_LAM_VIEC_PT... done ({len(llv_rows)} rows)")

    if has_lhpt_madangky:
        bulk_insert(conn, 'LICH_HEN_PT', ['MaLichHen', 'MaHoiVien', 'MaNhanVien', 'MaChiNhanh', 'NgayTap', 'BatDau', 'KetThuc', 'TrangThai', 'DiemDanhGia', 'NhanXet', 'MaDangKy'], lhpt_rows)
    else:
        bulk_insert(conn, 'LICH_HEN_PT', ['MaLichHen', 'MaHoiVien', 'MaNhanVien', 'MaChiNhanh', 'NgayTap', 'BatDau', 'KetThuc', 'TrangThai', 'DiemDanhGia', 'NhanXet'], lhpt_rows)
    print(f"Generating LICH_HEN_PT... done ({len(lhpt_rows)} rows)")
    lhpt_rows.clear()
    used_pt_slots.clear()

    # 15. CHECK_IN (350,000 rows, non-overlapping per member, max 1 open session on TODAY)
    NUM_CHECKIN = 350000
    checkin_rows = []
    gates = ['Cổng A', 'Cổng B', 'Cổng VIP']
    devices = ['FaceID-01', 'FaceID-02', 'QR-Scanner-01', 'RFID-Gate-01']
    off_peak_hours = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 20]
    peak_hours = [17, 18, 19]

    # Distribute 350,000 check-ins across members on distinct dates per member (no overlaps)
    member_visit_dates = {}
    idx = 0
    member_cursor = 0
    while idx < NUM_CHECKIN:
        m_id = (member_cursor % NUM_HOIVIEN) + 1
        member_cursor += 1
        ma_hv = f"HV{m_id:05d}"
        reg_d = hv_reg_dates[ma_hv]
        days_avail = max(0, (TODAY - reg_d).days)
        used = member_visit_dates.setdefault(ma_hv, set())
        # Pick a date not yet used by this member
        d_in = None
        for _ in range(15):
            cand = reg_d + timedelta(days=random.randint(0, days_avail))
            if cand not in used:
                d_in = cand
                used.add(cand)
                break
        if d_in is None:
            # Fallback: pick any member with plenty of days_avail
            continue

        idx += 1
        ma_cn = f"CN{random.randint(1, 12):02d}"
        h_in = random.choice(peak_hours) if random.random() < 0.55 else random.choice(off_peak_hours)
        m_in = random.randint(0, 59)
        dt_in = datetime.combine(d_in, time(h_in, m_in, 0))
        if dt_in > NOW:
            # Clamp to an earlier time on TODAY, or shift to yesterday if NOW is early morning
            if NOW.hour >= 7:
                dt_in = NOW - timedelta(hours=1, minutes=random.randint(1, 30))
            else:
                d_in = TODAY - timedelta(days=1)
                if d_in in used:
                    d_in = reg_d
                dt_in = datetime.combine(d_in, time(h_in, m_in, 0))

        # Only allow open session (ThoiGianRa IS NULL) when d_in == TODAY (~30% of TODAY visits)
        if dt_in.date() == TODAY and random.random() < 0.30:
            dt_out_str = None
        else:
            dt_out = dt_in + timedelta(minutes=random.randint(35, 130))
            max_out = min(NOW, datetime.combine(dt_in.date(), time(22, 0, 0))) if dt_in.date() == TODAY else datetime.combine(dt_in.date(), time(22, 0, 0))
            if dt_out > max_out:
                dt_out = max_out
            if dt_out < dt_in:
                dt_out = dt_in
            dt_out_str = dt_out.strftime('%Y-%m-%d %H:%M:%S')

        checkin_rows.append((
            f"CI{idx:07d}",
            ma_hv, ma_cn,
            dt_in.strftime('%Y-%m-%d %H:%M:%S'),
            dt_out_str,
            random.choice(gates),
            random.choice(devices),
        ))
        if len(checkin_rows) >= 100000:
            bulk_insert(conn, 'CHECK_IN', ['MaCheckIn', 'MaHoiVien', 'MaChiNhanh', 'ThoiGianVao', 'ThoiGianRa', 'CuaKiemSoat', 'ThietBi'], checkin_rows)
            checkin_rows.clear()
    if checkin_rows:
        bulk_insert(conn, 'CHECK_IN', ['MaCheckIn', 'MaHoiVien', 'MaChiNhanh', 'ThoiGianVao', 'ThoiGianRa', 'CuaKiemSoat', 'ThietBi'], checkin_rows)
    member_visit_dates.clear()
    print(f"Generating CHECK_IN... done ({NUM_CHECKIN} rows)")

    # 16. PHIEU_CHUYEN_KHO (500 rows) & 17. CHI_TIET_PHIEU_CHUYEN_KHO (1,500 rows)
    pck_rows = []
    ctpck_rows = []
    pck_statuses = ['Chờ duyệt', 'Đang chuyển', 'Hoàn thành', 'Hủy']
    ctpck_counter = 0
    for i in range(1, 501):
        ma_phieu = f"PCK{i:04d}"
        cn_xuat = f"CN{random.randint(1, 12):02d}"
        cn_nhap = f"CN{random.randint(1, 12):02d}"
        while cn_nhap == cn_xuat:
            cn_nhap = f"CN{random.randint(1, 12):02d}"
        ma_nv = random.choice(staff_by_branch[cn_xuat])
        ngay_dc = TODAY - timedelta(days=random.randint(0, 365))
        st = random.choices(pck_statuses, weights=[10, 10, 75, 5])[0]
        pck_rows.append((ma_phieu, cn_xuat, cn_nhap, ma_nv, ngay_dc.strftime('%Y-%m-%d 09:00:00'), st))

        for sp in random.sample(sp_ids, k=3):
            ctpck_counter += 1
            ctpck_rows.append((f"CTPCK{ctpck_counter:05d}", ma_phieu, sp, random.randint(5, 30)))

    bulk_insert(conn, 'PHIEU_CHUYEN_KHO', ['MaPhieu', 'MaChiNhanhXuat', 'MaChiNhanhNhap', 'MaNhanVien', 'NgayDieuChuyen', 'TrangThai'], pck_rows)
    print(f"Generating PHIEU_CHUYEN_KHO... done ({len(pck_rows)} rows)")

    bulk_insert(conn, 'CHI_TIET_PHIEU_CHUYEN_KHO', ['MaChiTietPhieu', 'MaPhieu', 'MaSanPham', 'SoLuong'], ctpck_rows)
    print(f"Generating CHI_TIET_PHIEU_CHUYEN_KHO... done ({len(ctpck_rows)} rows)")

    # Đồng bộ TongChiTieuNam, DiemTichLuy, MaHang từ HOA_DON thực tế
    print("Syncing HOI_VIEN TongChiTieuNam, DiemTichLuy, MaHang...")
    with conn.cursor() as cur:
        cur.execute("""
            WITH stats AS (
                SELECT
                    MaHoiVien,
                    COALESCE(SUM(CASE WHEN EXTRACT(YEAR FROM NgayLap) = EXTRACT(YEAR FROM CURRENT_DATE) THEN ThanhTien ELSE 0 END), 0) AS spent_year,
                    COALESCE(SUM(FLOOR(ThanhTien / 100000)), 0)::INTEGER AS pts
                FROM HOA_DON
                WHERE TrangThai = 'Đã thanh toán'
                GROUP BY MaHoiVien
            )
            UPDATE HOI_VIEN hv
            SET
                TongChiTieuNam = COALESCE(s.spent_year, 0),
                DiemTichLuy = COALESCE(s.pts, 0),
                MaHang = CASE
                    WHEN COALESCE(s.spent_year, 0) >= 30000000 THEN 'PLATINUM'
                    WHEN COALESCE(s.spent_year, 0) >= 15000000 THEN 'GOLD'
                    ELSE 'SILVER'
                END
            FROM stats s
            WHERE hv.MaHoiVien = s.MaHoiVien;
        """)
    conn.commit()
    print("Sync complete.")


def print_statistics(conn):
    """Print COUNT(*) for all 17 tables."""
    tables = [
        'HANG_HOI_VIEN', 'CHI_NHANH', 'GOI_DICH_VU', 'SAN_PHAM', 'NHAN_VIEN',
        'LICH_SU_CONG_TAC', 'HOI_VIEN', 'TON_KHO', 'HOA_DON', 'CHI_TIET_SAN_PHAM',
        'CHI_TIET_DICH_VU', 'DANG_KY_GOI', 'LICH_LAM_VIEC_PT', 'LICH_HEN_PT', 'CHECK_IN',
        'PHIEU_CHUYEN_KHO', 'CHI_TIET_PHIEU_CHUYEN_KHO',
    ]
    print("\n=== THỐNG KÊ DỮ LIỆU (17 BẢNG) ===")
    total = 0
    with conn.cursor() as cur:
        for t in tables:
            cur.execute(f"SELECT COUNT(*) FROM {t}")
            count = cur.fetchone()[0]
            total += count
            print(f"  {t:<30} {count:>10,} rows")
        print(f"  {'TỔNG CỘNG':<30} {total:>10,} rows")

        cur.execute("SELECT MaHang, COUNT(*) FROM HOI_VIEN GROUP BY MaHang ORDER BY MaHang;")
        print("\n=== PHÂN BỐ HẠNG HỘI VIÊN ===")
        for row in cur.fetchall():
            print(f"  {row[0]:<15} {row[1]:>6,} hội viên")


def main():
    global NOW, TODAY, CURRENT_YEAR
    db_config = get_db_config()
    conn = psycopg2.connect(**db_config)
    try:
        with conn.cursor() as cur:
            # Align seed clock with PostgreSQL session clock (works in both UTC and Asia/Ho_Chi_Minh)
            cur.execute("SELECT CURRENT_TIMESTAMP::timestamp(0);")
            NOW = cur.fetchone()[0]
            TODAY = NOW.date()
            CURRENT_YEAR = TODAY.year
            cur.execute("SET session_replication_role = 'replica';")
        generate_all_data(conn)
        with conn.cursor() as cur:
            cur.execute("SET session_replication_role = 'origin';")
        conn.commit()
        print_statistics(conn)
    finally:
        conn.close()


if __name__ == '__main__':
    main()
