CREATE TABLE HANG_HOI_VIEN (
    MaHang          VARCHAR(10)   PRIMARY KEY,
    TenHang         VARCHAR(30)   NOT NULL UNIQUE CHECK (TenHang IN ('Silver', 'Gold', 'Platinum')),
    DieuKienChiTieu NUMERIC(15,2) NOT NULL DEFAULT 0 CHECK (DieuKienChiTieu >= 0),
    TyLeChietKhau   NUMERIC(4,3)  NOT NULL DEFAULT 0 CHECK (TyLeChietKhau >= 0 AND TyLeChietKhau <= 1)
);

CREATE TABLE HOI_VIEN (
    MaHoiVien       VARCHAR(15)   PRIMARY KEY,
    MaHang          VARCHAR(10)   NOT NULL DEFAULT 'SILVER'
                    REFERENCES HANG_HOI_VIEN(MaHang) ON UPDATE CASCADE ON DELETE RESTRICT,
    HoTen           VARCHAR(100)  NOT NULL CHECK (LENGTH(TRIM(HoTen)) >= 2),
    SDT             VARCHAR(11)   NOT NULL UNIQUE CHECK (SDT ~ '^0[0-9]{9,10}$'),
    Email           VARCHAR(100)  NOT NULL CHECK (Email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    CCCD            CHAR(12)      NOT NULL UNIQUE CHECK (CCCD ~ '^[0-9]{12}$'),
    GioiTinh        VARCHAR(5)    NOT NULL CHECK (GioiTinh IN ('Nam', 'Nữ')),
    NgaySinh        DATE          NOT NULL CHECK (NgaySinh <= CURRENT_DATE - INTERVAL '15 years'),
    NgayDangKy      DATE          NOT NULL DEFAULT CURRENT_DATE CHECK (NgayDangKy <= CURRENT_DATE),
    TongChiTieuNam  NUMERIC(15,2) NOT NULL DEFAULT 0 CHECK (TongChiTieuNam >= 0),
    DiemTichLuy     INTEGER       NOT NULL DEFAULT 0 CHECK (DiemTichLuy >= 0)
);

CREATE TABLE CHI_NHANH (
    MaChiNhanh      VARCHAR(10)   PRIMARY KEY,
    TenChiNhanh     VARCHAR(100)  NOT NULL UNIQUE CHECK (LENGTH(TRIM(TenChiNhanh)) >= 2),
    TrangThai       VARCHAR(30)   NOT NULL DEFAULT 'Đang hoạt động'
                    CHECK (TrangThai IN ('Đang hoạt động', 'Tạm dừng', 'Đóng cửa')),
    DiaChi          VARCHAR(255)  NOT NULL CHECK (LENGTH(TRIM(DiaChi)) > 0),
    SoDienThoai     VARCHAR(11)   NOT NULL UNIQUE CHECK (SoDienThoai ~ '^0[0-9]{9,10}$'),
    GioMoCua        TIME          NOT NULL,
    GioDongCua      TIME          NOT NULL,
    CONSTRAINT CK_ChiNhanh_GioHoatDong CHECK (GioDongCua > GioMoCua)
);

CREATE TABLE NHAN_VIEN (
    MaNhanVien      VARCHAR(15)   PRIMARY KEY,
    MaChiNhanh      VARCHAR(10)   NOT NULL
                    REFERENCES CHI_NHANH(MaChiNhanh) ON UPDATE CASCADE ON DELETE RESTRICT,
    HoTen           VARCHAR(100)  NOT NULL CHECK (LENGTH(TRIM(HoTen)) >= 2),
    SDT             VARCHAR(11)   NOT NULL UNIQUE CHECK (SDT ~ '^0[0-9]{9,10}$'),
    Email           VARCHAR(100)  NULL CHECK (Email IS NULL OR Email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    CCCD            CHAR(12)      NOT NULL UNIQUE CHECK (CCCD ~ '^[0-9]{12}$'),
    GioiTinh        VARCHAR(5)    NULL CHECK (GioiTinh IN ('Nam', 'Nữ')),
    NgaySinh        DATE          NULL CHECK (NgaySinh <= CURRENT_DATE - INTERVAL '15 years'),
    DiaChi          VARCHAR(255)  NULL,
    LoaiNhanVien    VARCHAR(30)   NOT NULL
                    CHECK (LoaiNhanVien IN ('HLV', 'Lễ tân', 'Quản lý chi nhánh', 'Nhân viên bán hàng')),
    MucLuongCoBan   NUMERIC(15,2) NOT NULL DEFAULT 0 CHECK (MucLuongCoBan >= 0)
);

CREATE TABLE LICH_SU_CONG_TAC (
    MaLichSu          VARCHAR(20) PRIMARY KEY,
    MaNhanVien        VARCHAR(15) NOT NULL
                      REFERENCES NHAN_VIEN(MaNhanVien) ON UPDATE CASCADE ON DELETE RESTRICT,
    MaChiNhanh        VARCHAR(10) NOT NULL
                      REFERENCES CHI_NHANH(MaChiNhanh) ON UPDATE CASCADE ON DELETE RESTRICT,
    NgayBatDau        TIMESTAMP   NOT NULL,
    NgayKetThuc       TIMESTAMP   NULL,
    ChucVuTaiChiNhanh VARCHAR(30) NOT NULL
                      CHECK (ChucVuTaiChiNhanh IN ('HLV', 'Lễ tân', 'Quản lý chi nhánh', 'Nhân viên bán hàng')),
    CONSTRAINT UQ_LSCT_NV_NgayBD UNIQUE (MaNhanVien, NgayBatDau),
    CONSTRAINT CK_LSCT_ThoiGian  CHECK (NgayKetThuc IS NULL OR NgayKetThuc >= NgayBatDau)
);

CREATE TABLE GOI_DICH_VU (
    MaGoi           VARCHAR(15)   PRIMARY KEY,
    TenGoi          VARCHAR(100)  NOT NULL UNIQUE CHECK (LENGTH(TRIM(TenGoi)) >= 3),
    PhanLoaiDichVu  VARCHAR(20)   NOT NULL CHECK (PhanLoaiDichVu IN ('Gym', 'Yoga', 'PT 1-1', 'Spa')),
    ThoiHanSuDung   INTEGER       NULL CHECK (ThoiHanSuDung IS NULL OR ThoiHanSuDung > 0),
    DonGiaNiemYet   NUMERIC(15,2) NOT NULL CHECK (DonGiaNiemYet > 0)
);

CREATE TABLE SAN_PHAM (
    MaSanPham       VARCHAR(15)   PRIMARY KEY,
    TenSanPham      VARCHAR(150)  NOT NULL CHECK (LENGTH(TRIM(TenSanPham)) >= 2),
    DonGiaNiemYet   NUMERIC(15,2) NOT NULL CHECK (DonGiaNiemYet > 0),
    LoaiSanPham     VARCHAR(30)   NOT NULL
                    CHECK (LoaiSanPham IN ('Thực phẩm bổ sung', 'Phụ kiện', 'Đồ tập', 'Nước uống'))
);

CREATE TABLE TON_KHO (
    MaSanPham       VARCHAR(15)   NOT NULL
                    REFERENCES SAN_PHAM(MaSanPham) ON UPDATE CASCADE ON DELETE RESTRICT,
    MaChiNhanh      VARCHAR(10)   NOT NULL
                    REFERENCES CHI_NHANH(MaChiNhanh) ON UPDATE CASCADE ON DELETE RESTRICT,
    SoLuongTon      INTEGER       NOT NULL DEFAULT 0 CHECK (SoLuongTon >= 0),
    PRIMARY KEY (MaSanPham, MaChiNhanh)
);

CREATE TABLE PHIEU_CHUYEN_KHO (
    MaPhieu         VARCHAR(20)   PRIMARY KEY,
    MaChiNhanhXuat  VARCHAR(10)   NOT NULL
                    REFERENCES CHI_NHANH(MaChiNhanh) ON UPDATE CASCADE ON DELETE RESTRICT,
    MaChiNhanhNhap  VARCHAR(10)   NOT NULL
                    REFERENCES CHI_NHANH(MaChiNhanh) ON UPDATE CASCADE ON DELETE RESTRICT,
    MaNhanVien      VARCHAR(15)   NOT NULL
                    REFERENCES NHAN_VIEN(MaNhanVien) ON UPDATE CASCADE ON DELETE RESTRICT,
    NgayDieuChuyen  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
                    CHECK (NgayDieuChuyen <= CURRENT_TIMESTAMP),
    TrangThai       VARCHAR(20)   NOT NULL DEFAULT 'Chờ duyệt'
                    CHECK (TrangThai IN ('Chờ duyệt', 'Đang chuyển', 'Hoàn thành', 'Hủy')),
    CONSTRAINT CK_PCK_KhacChiNhanh CHECK (MaChiNhanhNhap <> MaChiNhanhXuat)
);

CREATE TABLE CHI_TIET_PHIEU_CHUYEN_KHO (
    MaChiTietPhieu  VARCHAR(20)   PRIMARY KEY,
    MaPhieu         VARCHAR(20)   NOT NULL
                    REFERENCES PHIEU_CHUYEN_KHO(MaPhieu) ON UPDATE CASCADE ON DELETE CASCADE,
    MaSanPham       VARCHAR(15)   NOT NULL
                    REFERENCES SAN_PHAM(MaSanPham) ON UPDATE CASCADE ON DELETE RESTRICT,
    SoLuong         INTEGER       NOT NULL CHECK (SoLuong > 0),
    CONSTRAINT UQ_CTPCK_Phieu_SP UNIQUE (MaPhieu, MaSanPham)
);

CREATE TABLE HOA_DON (
    MaHoaDon          VARCHAR(20)   PRIMARY KEY,
    MaNhanVien        VARCHAR(15)   NULL
                      REFERENCES NHAN_VIEN(MaNhanVien) ON UPDATE CASCADE ON DELETE RESTRICT,
    MaHoiVien         VARCHAR(15)   NOT NULL
                      REFERENCES HOI_VIEN(MaHoiVien) ON UPDATE CASCADE ON DELETE RESTRICT,
    MaChiNhanh        VARCHAR(10)   NOT NULL
                      REFERENCES CHI_NHANH(MaChiNhanh) ON UPDATE CASCADE ON DELETE RESTRICT,
    NgayLap           TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
                      CHECK (NgayLap <= CURRENT_TIMESTAMP),
    TongTien          NUMERIC(15,2) NOT NULL DEFAULT 0 CHECK (TongTien >= 0),
    GiamGia           NUMERIC(15,2) NOT NULL DEFAULT 0 CHECK (GiamGia >= 0 AND GiamGia <= TongTien),
    ThanhTien         NUMERIC(15,2) NOT NULL DEFAULT 0 CHECK (ThanhTien >= 0 AND ThanhTien = TongTien - GiamGia),
    KenhLap           VARCHAR(10)   NOT NULL CHECK (KenhLap IN ('Online', 'Offline')),
    HinhThucThanhToan VARCHAR(20)   NOT NULL CHECK (HinhThucThanhToan IN ('Tiền mặt', 'VNPay', 'Thẻ')),
    TrangThai         VARCHAR(20)   NOT NULL DEFAULT 'Chưa thanh toán'
                      CHECK (TrangThai IN ('Chưa thanh toán', 'Đã thanh toán', 'Đã hủy')),
    NgayHuy           TIMESTAMP     NULL,
    LyDoHuy           VARCHAR(255)  NULL,
    CONSTRAINT CK_HD_KenhLap_NV CHECK (
        (KenhLap = 'Online' AND MaNhanVien IS NULL) OR (KenhLap = 'Offline' AND MaNhanVien IS NOT NULL)
    ),
    CONSTRAINT CK_HD_HuyHoaDon CHECK (
        (TrangThai = 'Đã hủy' AND NgayHuy IS NOT NULL AND LyDoHuy IS NOT NULL)
        OR (TrangThai <> 'Đã hủy' AND NgayHuy IS NULL)
    )
);

CREATE TABLE CHI_TIET_SAN_PHAM (
    MaHoaDon        VARCHAR(20)   NOT NULL
                    REFERENCES HOA_DON(MaHoaDon) ON UPDATE CASCADE ON DELETE CASCADE,
    MaSanPham       VARCHAR(15)   NOT NULL
                    REFERENCES SAN_PHAM(MaSanPham) ON UPDATE CASCADE ON DELETE RESTRICT,
    SoLuong         INTEGER       NOT NULL CHECK (SoLuong > 0),
    DonGia          NUMERIC(15,2) NOT NULL CHECK (DonGia > 0),
    ThanhTien       NUMERIC(15,2) GENERATED ALWAYS AS (SoLuong * DonGia) STORED,
    PRIMARY KEY (MaHoaDon, MaSanPham)
);

CREATE TABLE CHI_TIET_DICH_VU (
    MaHoaDon        VARCHAR(20)   NOT NULL
                    REFERENCES HOA_DON(MaHoaDon) ON UPDATE CASCADE ON DELETE CASCADE,
    MaGoi           VARCHAR(15)   NOT NULL
                    REFERENCES GOI_DICH_VU(MaGoi) ON UPDATE CASCADE ON DELETE RESTRICT,
    SoLuong         INTEGER       NOT NULL CHECK (SoLuong >= 1),
    DonGia          NUMERIC(15,2) NOT NULL CHECK (DonGia > 0),
    ThanhTien       NUMERIC(15,2) GENERATED ALWAYS AS (SoLuong * DonGia) STORED,
    PRIMARY KEY (MaHoaDon, MaGoi)
);

CREATE TABLE DANG_KY_GOI (
    MaDangKy        VARCHAR(20)   PRIMARY KEY,
    MaHoiVien       VARCHAR(15)   NOT NULL
                    REFERENCES HOI_VIEN(MaHoiVien) ON UPDATE CASCADE ON DELETE RESTRICT,
    MaGoi           VARCHAR(15)   NOT NULL
                    REFERENCES GOI_DICH_VU(MaGoi) ON UPDATE CASCADE ON DELETE RESTRICT,
    MaHoaDon        VARCHAR(20)   NOT NULL
                    REFERENCES HOA_DON(MaHoaDon) ON UPDATE CASCADE ON DELETE RESTRICT,
    NgayBatDau      DATE          NOT NULL DEFAULT CURRENT_DATE,
    NgayKetThuc     DATE          NOT NULL,
    TrangThai       VARCHAR(20)   NOT NULL DEFAULT 'Chờ thanh toán'
                    CHECK (TrangThai IN ('Chờ thanh toán', 'Đang hiệu lực', 'Hết hạn', 'Tạm dừng', 'Đã hủy')),
    CONSTRAINT CK_DKG_Ngay CHECK (NgayKetThuc >= NgayBatDau)
);

CREATE TABLE LICH_LAM_VIEC_PT (
    MaLichLamViec   VARCHAR(20)   PRIMARY KEY,
    MaNhanVien      VARCHAR(15)   NOT NULL
                    REFERENCES NHAN_VIEN(MaNhanVien) ON UPDATE CASCADE ON DELETE RESTRICT,
    MaChiNhanh      VARCHAR(10)   NOT NULL
                    REFERENCES CHI_NHANH(MaChiNhanh) ON UPDATE CASCADE ON DELETE RESTRICT,
    ThuTrongTuan    SMALLINT      NOT NULL CHECK (ThuTrongTuan BETWEEN 2 AND 8),
    GioBatDau       TIME          NOT NULL,
    GioKetThuc      TIME          NOT NULL,
    TrangThai       VARCHAR(20)   NOT NULL DEFAULT 'Đang áp dụng'
                    CHECK (TrangThai IN ('Đang áp dụng', 'Ngừng áp dụng')),
    CONSTRAINT CK_LLV_Gio CHECK (GioKetThuc > GioBatDau)
);

CREATE TABLE LICH_HEN_PT (
    MaLichHen       VARCHAR(20)   PRIMARY KEY,
    MaHoiVien       VARCHAR(15)   NOT NULL
                    REFERENCES HOI_VIEN(MaHoiVien) ON UPDATE CASCADE ON DELETE RESTRICT,
    MaNhanVien      VARCHAR(15)   NOT NULL
                    REFERENCES NHAN_VIEN(MaNhanVien) ON UPDATE CASCADE ON DELETE RESTRICT,
    MaChiNhanh      VARCHAR(10)   NOT NULL
                    REFERENCES CHI_NHANH(MaChiNhanh) ON UPDATE CASCADE ON DELETE RESTRICT,
    NgayTap         DATE          NOT NULL,
    BatDau          TIME          NOT NULL,
    KetThuc         TIME          NOT NULL,
    TrangThai       VARCHAR(20)   NOT NULL DEFAULT 'Đã đặt'
                    CHECK (TrangThai IN ('Đã đặt', 'Đã hoàn thành', 'Hủy')),
    DiemDanhGia     SMALLINT      NULL,
    NhanXet         VARCHAR(500)  NULL,
    CONSTRAINT CK_LHPT_Gio     CHECK (KetThuc > BatDau),
    CONSTRAINT CK_LHPT_DanhGia CHECK (
        (DiemDanhGia IS NULL AND NhanXet IS NULL)
        OR (TrangThai = 'Đã hoàn thành' AND (DiemDanhGia IS NULL OR DiemDanhGia BETWEEN 1 AND 5))
    )
);

CREATE TABLE CHECK_IN (
    MaCheckIn       VARCHAR(25)   PRIMARY KEY,
    MaHoiVien       VARCHAR(15)   NOT NULL
                    REFERENCES HOI_VIEN(MaHoiVien) ON UPDATE CASCADE ON DELETE RESTRICT,
    MaChiNhanh      VARCHAR(10)   NOT NULL
                    REFERENCES CHI_NHANH(MaChiNhanh) ON UPDATE CASCADE ON DELETE RESTRICT,
    ThoiGianVao     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ThoiGianRa      TIMESTAMP     NULL,
    CuaKiemSoat     VARCHAR(50)   NOT NULL CHECK (LENGTH(TRIM(CuaKiemSoat)) > 0),
    ThietBi         VARCHAR(50)   NOT NULL CHECK (LENGTH(TRIM(ThietBi)) > 0),
    CONSTRAINT CK_CI_ThoiGian CHECK (ThoiGianRa IS NULL OR ThoiGianRa >= ThoiGianVao)
);
