import { dbPool, withTransaction } from '../../config/database.js';
import { AppError } from '../../utils/appError.js';
import { generateEntityId } from '../../utils/moduleHelpers.js';
import type {
  PosCatalogResponseDto,
  PosCheckoutReceiptDto,
  PosPackageItemDto,
  PosProductItemDto,
} from './memberships.types.js';

export const membershipsRepository = {
  async getPosCatalog(branchId: string): Promise<PosCatalogResponseDto | null> {
    const branchRes = await dbPool.query<{ branchId: string; branchName: string }>(
      `SELECT MaChiNhanh AS "branchId", TenChiNhanh AS "branchName" FROM public.CHI_NHANH WHERE MaChiNhanh = $1`,
      [branchId],
    );
    const branch = branchRes.rows[0];
    if (!branch) return null;

    const [pkgRes, prodRes] = await Promise.all([
      dbPool.query<{
        packageId: string;
        packageName: string;
        category: string;
        durationDays: number | null;
        ptSessions: number | null;
        unitPrice: string;
        branchStatus: 'Đang hoạt động' | 'Tạm ngừng';
      }>(
        `
        SELECT
          g.MaGoi AS "packageId",
          g.TenGoi AS "packageName",
          g.PhanLoaiDichVu AS "category",
          g.ThoiHanSuDung AS "durationDays",
          g.SoBuoiPT AS "ptSessions",
          g.DonGiaNiemYet::text AS "unitPrice",
          COALESCE(dv.TrangThai, 'Đang hoạt động') AS "branchStatus"
        FROM public.GOI_DICH_VU g
        LEFT JOIN public.DICH_VU_CHI_NHANH dv
          ON dv.MaGoi = g.MaGoi AND dv.MaChiNhanh = $1
        ORDER BY g.PhanLoaiDichVu ASC, g.DonGiaNiemYet ASC
        `,
        [branchId],
      ),
      dbPool.query<{
        productId: string;
        productName: string;
        productType: string;
        unitPrice: string;
        stockQty: number;
        stockStatus: string;
      }>(
        `
        SELECT
          MaSanPham AS "productId",
          TenSanPham AS "productName",
          LoaiSanPham AS "productType",
          DonGiaNiemYet::text AS "unitPrice",
          SoLuongTon AS "stockQty",
          TrangThaiTonKho AS "stockStatus"
        FROM public.v_ton_kho_chi_nhanh
        WHERE MaChiNhanh = $1
        ORDER BY LoaiSanPham ASC, TenSanPham ASC
        `,
        [branchId],
      ),
    ]);

    const packages: PosPackageItemDto[] = pkgRes.rows.map((r) => ({
      packageId: r.packageId,
      packageName: r.packageName,
      category: r.category,
      durationDays: r.durationDays,
      ptSessions: r.ptSessions,
      unitPrice: Number(r.unitPrice),
      branchStatus: r.branchStatus,
    }));

    const products: PosProductItemDto[] = prodRes.rows.map((r) => ({
      productId: r.productId,
      productName: r.productName,
      productType: r.productType,
      unitPrice: Number(r.unitPrice),
      stockQty: r.stockQty,
      stockStatus: r.stockStatus,
    }));

    return {
      branchId: branch.branchId,
      branchName: branch.branchName,
      packages,
      products,
    };
  },

  async executePosCheckout(params: {
    invoiceId: string;
    branchId: string;
    staffId: string;
    memberId: string;
    paymentMethod: 'Tiền mặt' | 'VNPay' | 'Thẻ';
    serviceItems: Array<{ packageId: string; quantity: number }>;
    productItems: Array<{ productId: string; quantity: number }>;
  }): Promise<PosCheckoutReceiptDto> {
    return withTransaction(async (client) => {
      // 1. Insert pending offline invoice
      await client.query(
        `
        INSERT INTO public.HOA_DON
          (MaHoaDon, MaNhanVien, MaHoiVien, MaChiNhanh, NgayLap, TongTien, GiamGia, ThanhTien, KenhLap, HinhThucThanhToan, TrangThai)
        VALUES
          ($1, $2, $3, $4, CURRENT_TIMESTAMP, 0, 0, 0, 'Offline', $5, 'Chưa thanh toán')
        `,
        [
          params.invoiceId,
          params.staffId,
          params.memberId,
          params.branchId,
          params.paymentMethod,
        ],
      );

      // 2. Insert service line items + pending DANG_KY_GOI records
      for (const item of params.serviceItems) {
        const pkgRes = await client.query<{ unitPrice: string; durationDays: number | null }>(
          `SELECT DonGiaNiemYet::text AS "unitPrice", ThoiHanSuDung AS "durationDays" FROM public.GOI_DICH_VU WHERE MaGoi = $1`,
          [item.packageId],
        );
        const pkg = pkgRes.rows[0];
        if (!pkg) {
          throw new AppError(404, 'PACKAGE_NOT_FOUND', `Không tìm thấy gói dịch vụ ${item.packageId}`);
        }

        await client.query(
          `
          INSERT INTO public.CHI_TIET_DICH_VU (MaHoaDon, MaGoi, SoLuong, DonGia)
          VALUES ($1, $2, $3, $4::numeric)
          `,
          [params.invoiceId, item.packageId, item.quantity, pkg.unitPrice],
        );

        const durationDays = pkg.durationDays ?? 30;
        for (let i = 0; i < item.quantity; i += 1) {
          const subscriptionId = generateEntityId('DKG', 20);
          await client.query(
            `
            INSERT INTO public.DANG_KY_GOI
              (MaDangKy, MaHoiVien, MaGoi, MaHoaDon, NgayBatDau, NgayKetThuc, TrangThai)
            VALUES
              ($1, $2, $3, $4, CURRENT_DATE, CURRENT_DATE + make_interval(days => $5), 'Chờ thanh toán')
            `,
            [subscriptionId, params.memberId, item.packageId, params.invoiceId, durationDays],
          );
        }
      }

      // 3. Insert product line items
      for (const item of params.productItems) {
        const prodRes = await client.query<{ unitPrice: string }>(
          `SELECT DonGiaNiemYet::text AS "unitPrice" FROM public.SAN_PHAM WHERE MaSanPham = $1`,
          [item.productId],
        );
        const prod = prodRes.rows[0];
        if (!prod) {
          throw new AppError(404, 'PRODUCT_NOT_FOUND', `Không tìm thấy sản phẩm ${item.productId}`);
        }

        await client.query(
          `
          INSERT INTO public.CHI_TIET_SAN_PHAM (MaHoaDon, MaSanPham, SoLuong, DonGia)
          VALUES ($1, $2, $3, $4::numeric)
          `,
          [params.invoiceId, item.productId, item.quantity, prod.unitPrice],
        );
      }

      // 4. Compute member tier discount using PostgreSQL function fn_tinh_giamgia_theo_hang
      await client.query(
        `
        UPDATE public.HOA_DON
        SET GiamGia = public.fn_tinh_giamgia_theo_hang(MaHoiVien, TongTien)
        WHERE MaHoaDon = $1
        `,
        [params.invoiceId],
      );

      // 5. Execute official atomic payment procedure (deducts TON_KHO, activates DANG_KY_GOI, updates HOI_VIEN tier/points)
      await client.query(`CALL public.sp_thanh_toan_hoa_don($1, $2)`, [
        params.invoiceId,
        params.paymentMethod,
      ]);

      // 6. Read back finalized receipt
      const headerRes = await client.query<{
        invoiceId: string;
        branchId: string;
        branchName: string;
        staffId: string;
        staffName: string;
        memberId: string;
        memberName: string;
        memberPhone: string;
        memberTier: string;
        memberLoyaltyPoints: number;
        createdAt: Date;
        grossAmount: string;
        discountAmount: string;
        finalAmount: string;
        paymentMethod: 'Tiền mặt' | 'VNPay' | 'Thẻ';
        status: string;
      }>(
        `
        SELECT
          hd.MaHoaDon AS "invoiceId",
          hd.MaChiNhanh AS "branchId",
          cn.TenChiNhanh AS "branchName",
          hd.MaNhanVien AS "staffId",
          COALESCE(nv.HoTen, hd.MaNhanVien) AS "staffName",
          hd.MaHoiVien AS "memberId",
          hv.HoTen AS "memberName",
          hv.SDT AS "memberPhone",
          COALESCE(hhv.TenHang, 'Chưa xếp hạng') AS "memberTier",
          hv.DiemTichLuy AS "memberLoyaltyPoints",
          hd.NgayLap AS "createdAt",
          hd.TongTien::text AS "grossAmount",
          hd.GiamGia::text AS "discountAmount",
          hd.ThanhTien::text AS "finalAmount",
          hd.HinhThucThanhToan AS "paymentMethod",
          hd.TrangThai AS "status"
        FROM public.HOA_DON hd
        JOIN public.CHI_NHANH cn ON cn.MaChiNhanh = hd.MaChiNhanh
        JOIN public.HOI_VIEN hv ON hv.MaHoiVien = hd.MaHoiVien
        LEFT JOIN public.HANG_HOI_VIEN hhv ON hhv.MaHang = hv.MaHang
        LEFT JOIN public.NHAN_VIEN nv ON nv.MaNhanVien = hd.MaNhanVien
        WHERE hd.MaHoaDon = $1
        `,
        [params.invoiceId],
      );

      const h = headerRes.rows[0];
      if (!h) {
        throw new AppError(500, 'RECEIPT_LOAD_FAILED', 'Không thể đọc lại hóa đơn vừa thanh toán');
      }

      const [svcLines, prodLines] = await Promise.all([
        client.query<{
          packageId: string;
          packageName: string;
          quantity: number;
          unitPrice: string;
          lineTotal: string;
        }>(
          `
          SELECT
            ct.MaGoi AS "packageId",
            g.TenGoi AS "packageName",
            ct.SoLuong AS "quantity",
            ct.DonGia::text AS "unitPrice",
            ct.ThanhTien::text AS "lineTotal"
          FROM public.CHI_TIET_DICH_VU ct
          JOIN public.GOI_DICH_VU g ON g.MaGoi = ct.MaGoi
          WHERE ct.MaHoaDon = $1
          `,
          [params.invoiceId],
        ),
        client.query<{
          productId: string;
          productName: string;
          quantity: number;
          unitPrice: string;
          lineTotal: string;
        }>(
          `
          SELECT
            ct.MaSanPham AS "productId",
            sp.TenSanPham AS "productName",
            ct.SoLuong AS "quantity",
            ct.DonGia::text AS "unitPrice",
            ct.ThanhTien::text AS "lineTotal"
          FROM public.CHI_TIET_SAN_PHAM ct
          JOIN public.SAN_PHAM sp ON sp.MaSanPham = ct.MaSanPham
          WHERE ct.MaHoaDon = $1
          `,
          [params.invoiceId],
        ),
      ]);

      return {
        invoiceId: h.invoiceId,
        branchId: h.branchId,
        branchName: h.branchName,
        staffId: h.staffId,
        staffName: h.staffName,
        memberId: h.memberId,
        memberName: h.memberName,
        memberPhone: h.memberPhone,
        memberTier: h.memberTier,
        memberLoyaltyPoints: h.memberLoyaltyPoints,
        createdAt: h.createdAt.toISOString(),
        grossAmount: Number(h.grossAmount),
        discountAmount: Number(h.discountAmount),
        finalAmount: Number(h.finalAmount),
        paymentMethod: h.paymentMethod,
        channel: 'Offline',
        status: h.status,
        serviceItems: svcLines.rows.map((r) => ({
          packageId: r.packageId,
          packageName: r.packageName,
          quantity: r.quantity,
          unitPrice: Number(r.unitPrice),
          lineTotal: Number(r.lineTotal),
        })),
        productItems: prodLines.rows.map((r) => ({
          productId: r.productId,
          productName: r.productName,
          quantity: r.quantity,
          unitPrice: Number(r.unitPrice),
          lineTotal: Number(r.lineTotal),
        })),
      };
    });
  },

  async listSubscriptions(params: {
    memberId?: string;
    branchId?: string;
    limit?: number;
  }): Promise<
    Array<{
      subscriptionId: string;
      memberId: string;
      packageId: string;
      packageName: string;
      category: string;
      branchId: string;
      startDate: string;
      endDate: string;
      status: string;
      remainingPtSessions: number;
    }>
  > {
    const conditions: string[] = [];
    const values: unknown[] = [];
    if (params.memberId) {
      values.push(params.memberId);
      conditions.push(`dk.MaHoiVien = $${values.length}`);
    }
    if (params.branchId) {
      values.push(params.branchId);
      conditions.push(`hd.MaChiNhanh = $${values.length}`);
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    values.push(Math.min(Math.max(params.limit ?? 50, 1), 100));

    const res = await dbPool.query<{
      subscriptionId: string;
      memberId: string;
      packageId: string;
      packageName: string;
      category: string;
      branchId: string;
      startDate: string;
      endDate: string;
      status: string;
      remainingPtSessions: number;
    }>(
      `
      SELECT
        dk.MaDangKy AS "subscriptionId",
        dk.MaHoiVien AS "memberId",
        dk.MaGoi AS "packageId",
        g.TenGoi AS "packageName",
        g.PhanLoaiDichVu AS "category",
        hd.MaChiNhanh AS "branchId",
        TO_CHAR(dk.NgayBatDau, 'YYYY-MM-DD') AS "startDate",
        TO_CHAR(dk.NgayKetThuc, 'YYYY-MM-DD') AS "endDate",
        dk.TrangThai AS "status",
        dk.SoBuoiConLai::int AS "remainingPtSessions"
      FROM public.DANG_KY_GOI dk
      JOIN public.GOI_DICH_VU g ON g.MaGoi = dk.MaGoi
      JOIN public.HOA_DON hd ON hd.MaHoaDon = dk.MaHoaDon
      ${whereClause}
      ORDER BY dk.NgayKetThuc DESC, dk.MaDangKy DESC
      LIMIT $${values.length}
      `,
      values,
    );
    return res.rows;
  },
};
