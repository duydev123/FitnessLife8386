import { withTransaction } from '../../config/database.js';
import type { AuthUser } from '../../types/auth.types.js';
import { BRANCH_SCOPED_ROLES, ROLES } from '../../types/roles.js';
import { AppError } from '../../utils/appError.js';
import { consumeMemberQrPass } from '../../utils/qrPass.js';
import { checkinRepository } from './checkin.repository.js';
import type {
  BranchOccupancyDto,
  CheckinActionResult,
  CheckinHistoryResult,
  CheckoutActionResult,
} from './checkin.types.js';

function mapProcedureErrorStatus(code: string): number {
  switch (code) {
    case 'MEMBER_NOT_FOUND':
    case 'BRANCH_NOT_FOUND':
    case 'NO_ACTIVE_SESSION':
      return 404;
    case 'ALREADY_CHECKED_IN':
    case 'BRANCH_FULL':
      return 409;
    case 'BRANCH_INACTIVE':
    case 'OUTSIDE_OPENING_HOURS':
    case 'NO_ELIGIBLE_MEMBERSHIP':
    case 'INVALID_CHECKOUT_TIME':
      return 422;
    default:
      return 400;
  }
}

export const checkinService = {
  async checkIn(
    user: AuthUser,
    input: {
      maHoiVien?: string | undefined;
      qrToken?: string | undefined;
      verifyLast4?: string | undefined;
      branchId?: string | undefined;
      cuaKiemSoat: string;
      thietBi: string;
      thoiGian?: string | undefined;
    },
  ): Promise<CheckinActionResult> {
    const targetBranch = input.branchId ?? user.branchId;
    if (!targetBranch) {
      throw new AppError(400, 'BRANCH_REQUIRED', 'Mã chi nhánh là bắt buộc để thực hiện check-in');
    }

    const { resolvedMemberId, spResult } = await withTransaction(async (client) => {
      let memberId: string | undefined;
      if (input.qrToken) {
        const consumed = await consumeMemberQrPass(client, input.qrToken, input.thietBi || user.userId, 'CHECKIN');
        memberId = consumed.maHoiVien;
      } else {
        memberId = input.maHoiVien?.trim();
        if (!memberId) {
          throw new AppError(400, 'MEMBER_ID_REQUIRED', 'Mã hội viên hoặc mã QR là bắt buộc');
        }
        if (user.role === ROLES.KIOSK) {
          if (!input.verifyLast4) {
            throw new AppError(
              401,
              'IDENTITY_VERIFICATION_REQUIRED',
              'Kiosk tự động yêu cầu nhập 4 số cuối SĐT hoặc CCCD khi check-in thủ công',
            );
          }
          const matched = await checkinRepository.verifyMemberLast4(memberId, input.verifyLast4, client);
          if (!matched) {
            throw new AppError(
              401,
              'INVALID_IDENTITY_VERIFICATION',
              '4 số cuối SĐT/CCCD không khớp với hồ sơ hội viên',
            );
          }
        }
      }

      const sp = await checkinRepository.callSpCheckin(
        {
          maHoiVien: memberId,
          branchId: targetBranch,
          cuaKiemSoat: input.cuaKiemSoat,
          thietBi: input.thietBi,
          thoiGian: input.thoiGian,
        },
        client,
      );

      if (!sp.p_success || !sp.p_macheckin) {
        throw new AppError(
          mapProcedureErrorStatus(sp.p_code),
          sp.p_code,
          sp.p_message,
        );
      }

      return { resolvedMemberId: memberId, spResult: sp };
    });

    const [member, occupancy] = await Promise.all([
      checkinRepository.getMemberSnapshot(resolvedMemberId),
      checkinRepository.getBranchOccupancy(targetBranch, 1),
    ]);

    return {
      maCheckIn: spResult.p_macheckin!,
      maHoiVien: resolvedMemberId,
      maChiNhanh: targetBranch,
      code: spResult.p_code,
      message: spResult.p_message,
      thoiGian: input.thoiGian ?? new Date().toISOString(),
      member,
      occupancy: occupancy
        ? {
            activeCount: occupancy.activeCount,
            sucChua: occupancy.sucChua,
            occupancyRate: occupancy.occupancyRate,
          }
        : null,
    };
  },

  async checkOut(
    user: AuthUser,
    input: {
      maHoiVien?: string | undefined;
      qrToken?: string | undefined;
      verifyLast4?: string | undefined;
      thoiGianRa?: string | undefined;
    },
  ): Promise<CheckoutActionResult> {
    const { resolvedMemberId, spResult } = await withTransaction(async (client) => {
      let memberId: string | undefined;
      if (input.qrToken) {
        const consumed = await consumeMemberQrPass(client, input.qrToken, user.userId, 'CHECKOUT');
        memberId = consumed.maHoiVien;
      } else {
        memberId = input.maHoiVien?.trim();
        if (!memberId) {
          throw new AppError(400, 'MEMBER_ID_REQUIRED', 'Mã hội viên hoặc mã QR là bắt buộc');
        }
        if (user.role === ROLES.KIOSK) {
          if (!input.verifyLast4) {
            throw new AppError(
              401,
              'IDENTITY_VERIFICATION_REQUIRED',
              'Kiosk tự động yêu cầu nhập 4 số cuối SĐT hoặc CCCD khi check-out thủ công',
            );
          }
          const matched = await checkinRepository.verifyMemberLast4(memberId, input.verifyLast4, client);
          if (!matched) {
            throw new AppError(
              401,
              'INVALID_IDENTITY_VERIFICATION',
              '4 số cuối SĐT/CCCD không khớp với hồ sơ hội viên',
            );
          }
        }
      }

      const sp = await checkinRepository.callSpCheckout(
        {
          maHoiVien: memberId,
          thoiGianRa: input.thoiGianRa,
        },
        client,
      );

      if (!sp.p_success || !sp.p_macheckin) {
        throw new AppError(
          mapProcedureErrorStatus(sp.p_code),
          sp.p_code,
          sp.p_message,
        );
      }

      return { resolvedMemberId: memberId, spResult: sp };
    });

    return {
      maCheckIn: spResult.p_macheckin!,
      maHoiVien: resolvedMemberId,
      code: spResult.p_code,
      message: spResult.p_message,
      thoiGianRa: input.thoiGianRa ?? new Date().toISOString(),
    };
  },

  async getOccupancy(branchId: string, role?: AuthUser['role']): Promise<BranchOccupancyDto> {
    const occupancy = await checkinRepository.getBranchOccupancy(branchId, role === ROLES.KIOSK ? 0 : 25);
    if (!occupancy) {
      throw new AppError(404, 'BRANCH_NOT_FOUND', `Chi nhánh ${branchId} không tồn tại`);
    }
    if (role === ROLES.KIOSK) {
      return {
        ...occupancy,
        activeSessions: [],
      };
    }
    return occupancy;
  },

  async getHistory(
    user: AuthUser,
    query: {
      branchId?: string | undefined;
      maHoiVien?: string | undefined;
      from?: string | undefined;
      to?: string | undefined;
      activeOnly?: 'true' | 'false' | undefined;
      page: number;
      limit: number;
    },
  ): Promise<CheckinHistoryResult> {
    const scopedBranchId = BRANCH_SCOPED_ROLES.includes(user.role)
      ? user.branchId
      : query.branchId;

    const { items, total } = await checkinRepository.getHistory({
      branchId: scopedBranchId,
      maHoiVien: query.maHoiVien,
      from: query.from,
      to: query.to,
      activeOnly: query.activeOnly === 'true',
      page: query.page,
      limit: query.limit,
    });

    return {
      items,
      total,
      page: query.page,
      limit: query.limit,
    };
  },
};

