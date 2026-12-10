import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '../../config/env.js';
import type { AuthUser } from '../../types/auth.types.js';
import { AppError } from '../../utils/appError.js';
import { memberPortalRepository } from './member-portal.repository.js';
import type { OnlineCheckoutReceiptDto } from './member-portal.types.js';

const checkoutIdempotencyCache = new Map<
  string,
  { expiresAt: number; promise: Promise<OnlineCheckoutReceiptDto> }
>();

function getPaymentMode(): 'SIMULATED_SANDBOX' | 'DISABLED' {
  return env.NODE_ENV === 'production' ? 'DISABLED' : 'SIMULATED_SANDBOX';
}

function assertMockPaymentEnabled() {
  if (getPaymentMode() === 'DISABLED') {
    throw new AppError(
      403,
      'MOCK_PAYMENT_DISABLED',
      'Cổng thanh toán giả lập đã bị vô hiệu hóa trong môi trường production',
    );
  }
}

function verifyHmacSignature(payloadString: string, signature: string | undefined, secret: string) {
  if (!signature || !signature.trim()) {
    throw new AppError(401, 'MISSING_PAYMENT_SIGNATURE', 'Thiếu chữ ký xác thực callback thanh toán');
  }
  const expected = createHmac('sha256', secret).update(payloadString).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(signature.trim(), 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new AppError(401, 'INVALID_PAYMENT_SIGNATURE', 'Chữ ký callback thanh toán không hợp lệ');
  }
}

function resolveMemberId(user: AuthUser): string {
  const memberId = user.memberId ?? user.userId;
  if (!memberId) {
    throw new AppError(403, 'MEMBER_PROFILE_REQUIRED', 'Tài khoản chưa liên kết hồ sơ hội viên');
  }
  return memberId;
}

export const memberPortalService = {
  async getOverview(user: AuthUser) {
    const memberId = resolveMemberId(user);
    const overview = await memberPortalRepository.getOverview(memberId);
    if (!overview) {
      throw new AppError(404, 'MEMBER_NOT_FOUND', 'Không tìm thấy hồ sơ hội viên');
    }
    return overview;
  },

  async getMemberships(
    user: AuthUser,
    query: {
      search?: string;
      status: 'all' | 'Đang hiệu lực' | 'Sắp hết hạn' | 'Hết hạn' | 'Chờ thanh toán';
      category: 'all' | 'Gym' | 'PT 1-1' | 'Yoga' | 'Spa';
      sort: 'exp_asc' | 'exp_desc' | 'purchase_desc';
      page: number;
      limit: number;
    },
  ) {
    const memberId = resolveMemberId(user);
    return memberPortalRepository.getMemberships({ memberId, ...query });
  },

  async updateProfile(
    user: AuthUser,
    input: { hoTen: string; sdt: string; gioiTinh: 'Nam' | 'Nữ'; ngaySinh: string },
  ) {
    const memberId = resolveMemberId(user);
    await memberPortalRepository.updateProfile(memberId, input);
    return this.getOverview(user);
  },

  async getStoreCatalog(branchId: string, search?: string, category: 'all' | 'packages' | 'products' = 'all') {
    const catalog = await memberPortalRepository.getStoreCatalog(branchId, search);
    if (!catalog) {
      throw new AppError(404, 'BRANCH_NOT_FOUND', `Chi nhánh ${branchId} không tồn tại hoặc đã ngừng hoạt động`);
    }
    if (category === 'packages') {
      return { ...catalog, products: [] };
    }
    if (category === 'products') {
      return { ...catalog, packages: [] };
    }
    return catalog;
  },

  async checkout(
    user: AuthUser,
    body: {
      branchId: string;
      paymentMethod: 'VNPay' | 'Thẻ';
      idempotencyKey?: string | undefined;
      serviceItems: Array<{ maGoi: string; soLuong: number }>;
      productItems: Array<{ maSanPham: string; soLuong: number }>;
    },
  ) {
    const memberId = resolveMemberId(user);
    if (body.idempotencyKey) {
      const cacheKey = `${memberId}:${body.idempotencyKey}`;
      const existing = checkoutIdempotencyCache.get(cacheKey);
      if (existing && existing.expiresAt > Date.now()) {
        return existing.promise;
      }
      const promise = memberPortalRepository
        .createOnlineInvoice({
          memberId,
          branchId: body.branchId,
          paymentMethod: body.paymentMethod,
          serviceItems: body.serviceItems,
          productItems: body.productItems,
        })
        .catch((err) => {
          checkoutIdempotencyCache.delete(cacheKey);
          throw err;
        });
      checkoutIdempotencyCache.set(cacheKey, { expiresAt: Date.now() + 120_000, promise });
      return promise;
    }

    return memberPortalRepository.createOnlineInvoice({
      memberId,
      branchId: body.branchId,
      paymentMethod: body.paymentMethod,
      serviceItems: body.serviceItems,
      productItems: body.productItems,
      paymentMode: getPaymentMode(),
    });
  },

  async getPaymentSession(user: AuthUser, maHoaDon: string) {
    const memberId = resolveMemberId(user);
    return memberPortalRepository.getMemberInvoiceDetail(memberId, maHoaDon, getPaymentMode());
  },

  async handlePaymentCallback(
    user: AuthUser,
    body: {
      maHoaDon: string;
      status: 'PAID' | 'FAILED' | 'CANCELLED' | 'TIMEOUT';
      signature?: string | undefined;
    },
  ) {
    assertMockPaymentEnabled();

    if (env.VNPAY_WEBHOOK_SECRET && body.signature) {
      verifyHmacSignature(`${body.maHoaDon}:${body.status}`, body.signature, env.VNPAY_WEBHOOK_SECRET);
    }

    const memberId = resolveMemberId(user);
    return memberPortalRepository.processPaymentCallback({
      memberId,
      maHoaDon: body.maHoaDon,
      status: body.status,
    });
  },

  async handleExternalWebhook(body: {
    maHoaDon: string;
    status: 'PAID' | 'FAILED' | 'CANCELLED' | 'TIMEOUT';
    amount: number;
    paymentMethod: 'VNPay' | 'Thẻ';
    transactionRef: string;
    signature?: string | undefined;
  }) {
    if (!env.VNPAY_WEBHOOK_SECRET) {
      throw new AppError(
        503,
        'WEBHOOK_NOT_CONFIGURED',
        'Webhook thanh toán chưa được cấu hình khóa bí mật trên máy chủ',
      );
    }

    const signedPayload = `${body.maHoaDon}:${body.amount}:${body.paymentMethod}:${body.transactionRef}:${body.status}`;
    verifyHmacSignature(signedPayload, body.signature, env.VNPAY_WEBHOOK_SECRET);

    return memberPortalRepository.processExternalWebhook(body);
  },

  async retryPayment(
    user: AuthUser,
    maHoaDon: string,
    paymentMethod?: 'VNPay' | 'Thẻ' | undefined,
  ) {
    assertMockPaymentEnabled();
    const memberId = resolveMemberId(user);
    return memberPortalRepository.retryPendingPayment({ memberId, maHoaDon, paymentMethod });
  },

  async cancelPendingPayment(user: AuthUser, maHoaDon: string) {
    assertMockPaymentEnabled();
    const memberId = resolveMemberId(user);
    return memberPortalRepository.cancelPendingPayment({ memberId, maHoaDon });
  },

  async getInvoiceDetail(user: AuthUser, maHoaDon: string) {
    const memberId = resolveMemberId(user);
    return memberPortalRepository.getMemberInvoiceDetail(memberId, maHoaDon, getPaymentMode());
  },

  async getPtOptions(user: AuthUser) {
    const memberId = resolveMemberId(user);
    return memberPortalRepository.getPtOptions(memberId);
  },

  async getPtSlots(query: { branchId: string; staffId: string; date: string }) {
    return memberPortalRepository.getPtSlots(query);
  },

  async bookPt(
    user: AuthUser,
    body: {
      maDangKy: string;
      maNhanVien: string;
      maChiNhanh: string;
      ngayTap: string;
      batDau: string;
      ketThuc: string;
    },
  ) {
    const memberId = resolveMemberId(user);
    return memberPortalRepository.bookPtAppointment({ memberId, ...body });
  },

  async reschedulePt(
    user: AuthUser,
    appointmentId: string,
    body: {
      maChiNhanh: string;
      maNhanVien: string;
      ngayTap: string;
      batDau: string;
      ketThuc: string;
    },
  ) {
    const memberId = resolveMemberId(user);
    await memberPortalRepository.reschedulePtAppointment({
      memberId,
      maLichHen: appointmentId,
      ...body,
    });
    return { updated: true };
  },

  async cancelPt(user: AuthUser, appointmentId: string) {
    const memberId = resolveMemberId(user);
    await memberPortalRepository.cancelPtAppointment(memberId, appointmentId);
    return { cancelled: true };
  },

  async getCheckinHistory(
    user: AuthUser,
    query: {
      branchId?: string | undefined;
      from?: string | undefined;
      to?: string | undefined;
      page: number;
      limit: number;
    },
  ) {
    const memberId = resolveMemberId(user);
    return memberPortalRepository.getCheckinHistory({ memberId, ...query });
  },

  async getPtHistory(user: AuthUser, query: { page: number; limit: number }) {
    const memberId = resolveMemberId(user);
    return memberPortalRepository.getPtHistory({ memberId, ...query });
  },

  async getInvoiceHistory(user: AuthUser, query: { page: number; limit: number }) {
    const memberId = resolveMemberId(user);
    return memberPortalRepository.getInvoiceHistory({ memberId, ...query });
  },

  async submitReview(
    user: AuthUser,
    body: { maLichHen: string; diemDanhGia: number; nhanXet?: string | undefined },
  ) {
    const memberId = resolveMemberId(user);
    await memberPortalRepository.submitPtReview({ memberId, ...body });
    return { submitted: true };
  },
};

