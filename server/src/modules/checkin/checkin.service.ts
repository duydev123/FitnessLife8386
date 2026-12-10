import type { AuthUser } from '../../types/auth.types.js';
import { BRANCH_SCOPED_ROLES, ROLES } from '../../types/roles.js';
import { AppError } from '../../utils/appError.js';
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
      maHoiVien: string;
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

    const spResult = await checkinRepository.callSpCheckin({
      maHoiVien: input.maHoiVien,
      branchId: targetBranch,
      cuaKiemSoat: input.cuaKiemSoat,
      thietBi: input.thietBi,
      thoiGian: input.thoiGian,
    });

    if (!spResult.p_success || !spResult.p_macheckin) {
      throw new AppError(
        mapProcedureErrorStatus(spResult.p_code),
        spResult.p_code,
        spResult.p_message,
      );
    }

    const [member, occupancy] = await Promise.all([
      checkinRepository.getMemberSnapshot(input.maHoiVien),
      checkinRepository.getBranchOccupancy(targetBranch, 1),
    ]);

    return {
      maCheckIn: spResult.p_macheckin,
      maHoiVien: input.maHoiVien,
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

  async checkOut(input: {
    maHoiVien: string;
    thoiGianRa?: string | undefined;
  }): Promise<CheckoutActionResult> {
    const spResult = await checkinRepository.callSpCheckout({
      maHoiVien: input.maHoiVien,
      thoiGianRa: input.thoiGianRa,
    });

    if (!spResult.p_success || !spResult.p_macheckin) {
      throw new AppError(
        mapProcedureErrorStatus(spResult.p_code),
        spResult.p_code,
        spResult.p_message,
      );
    }

    return {
      maCheckIn: spResult.p_macheckin,
      maHoiVien: input.maHoiVien,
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

