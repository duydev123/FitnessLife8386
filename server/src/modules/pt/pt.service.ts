import type { AuthUser } from '../../types/auth.types.js';
import { ROLES } from '../../types/roles.js';
import { AppError } from '../../utils/appError.js';
import { generateEntityId, resolveBranchId, toIsoDate } from '../../utils/moduleHelpers.js';
import { ptRepository } from './pt.repository.js';
import type {
  CreateAppointmentBody,
  CreateScheduleBody,
  ListAppointmentsQuery,
  ListSchedulesQuery,
  PtStatsQuery,
  RescheduleAppointmentBody,
  UpdateAppointmentStatusBody,
  UpdateScheduleStatusBody,
  UpdateScheduleTimeBody,
} from './pt.schema.js';
import type {
  PtAppointmentsResponseDto,
  PtBranchBoardResponseDto,
  PtRatingsStatsResponseDto,
  PtSchedulesResponseDto,
} from './pt.types.js';

function getCurrentWeekRange(): { from: string; to: string } {
  const now = new Date();
  const day = now.getDay(); // 0=Sun..6=Sat
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon);
  const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
  return { from: toIsoDate(mon), to: toIsoDate(sun) };
}

function resolveStaffId(user: AuthUser, queryStaffId?: string): string {
  if (user.role === ROLES.PERSONAL_TRAINER) {
    return user.userId;
  }
  if (!queryStaffId) {
    throw new AppError(400, 'STAFF_ID_REQUIRED', 'staffId is required');
  }
  return queryStaffId;
}

export const ptService = {
  async listSchedules(
    user: AuthUser,
    query: ListSchedulesQuery,
  ): Promise<PtSchedulesResponseDto> {
    const branchId = resolveBranchId(user, query.branchId);
    const staffId = resolveStaffId(user, query.staffId);

    const branch = await ptRepository.getBranchHours(branchId);
    if (!branch) {
      throw new AppError(404, 'BRANCH_NOT_FOUND', `Branch ${branchId} not found`);
    }

    const items = await ptRepository.listSchedules({ branchId, staffId });
    const activeItems = items.filter((item) => item.status === 'Đang áp dụng');
    const uniqueDays = new Set(activeItems.map((i) => i.dayOfWeek));
    const totalWeeklyHours = Number(
      activeItems.reduce((sum, i) => sum + i.durationHours, 0).toFixed(1),
    );

    return {
      branchId: branch.branchId,
      branchName: branch.branchName,
      openTime: branch.openTime,
      closeTime: branch.closeTime,
      summary: {
        workingDaysCount: uniqueDays.size,
        totalShiftsCount: activeItems.length,
        totalWeeklyHours,
      },
      items,
    };
  },

  async createSchedule(
    user: AuthUser,
    body: CreateScheduleBody,
  ): Promise<{ scheduleId: string }> {
    const branchId = resolveBranchId(user, body.branchId);
    const staffId = resolveStaffId(user, body.staffId);

    const branch = await ptRepository.getBranchHours(branchId);
    if (!branch) {
      throw new AppError(404, 'BRANCH_NOT_FOUND', `Branch ${branchId} not found`);
    }

    if (body.startTime < branch.openTime || body.endTime > branch.closeTime) {
      throw new AppError(
        400,
        'OUTSIDE_BRANCH_HOURS',
        `Ca làm việc phải nằm trong giờ mở cửa chi nhánh (${branch.openTime} – ${branch.closeTime})`,
      );
    }

    const overlapping = await ptRepository.hasOverlappingSchedule({
      staffId,
      branchId,
      dayOfWeek: body.dayOfWeek,
      startTime: body.startTime,
      endTime: body.endTime,
    });
    if (overlapping) {
      throw new AppError(409, 'SCHEDULE_OVERLAP', 'Ca làm việc bị trùng giờ với ca đã đăng ký');
    }

    const scheduleId = generateEntityId('LLV', 20);

    await ptRepository.createSchedule({
      scheduleId,
      staffId,
      branchId,
      dayOfWeek: body.dayOfWeek,
      startTime: body.startTime,
      endTime: body.endTime,
    });

    return { scheduleId };
  },

  async updateScheduleStatus(
    user: AuthUser,
    scheduleId: string,
    body: UpdateScheduleStatusBody,
  ): Promise<{ scheduleId: string; status: string }> {
    const existing = await ptRepository.findScheduleById(scheduleId);
    if (!existing) {
      throw new AppError(404, 'SCHEDULE_NOT_FOUND', `Không tìm thấy ca làm việc ${scheduleId}`);
    }
    if (user.role === ROLES.PERSONAL_TRAINER && existing.staffId !== user.userId) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn chỉ được chỉnh sửa ca làm việc của chính mình');
    }
    if (user.role !== ROLES.HEADQUARTERS && user.branchId && existing.branchId !== user.branchId) {
      throw new AppError(403, 'BRANCH_ACCESS_DENIED', 'Không thể chỉnh sửa ca làm việc chi nhánh khác');
    }

    await ptRepository.updateScheduleStatus(scheduleId, body.status);
    return { scheduleId, status: body.status };
  },

  async updateScheduleTime(
    user: AuthUser,
    scheduleId: string,
    body: UpdateScheduleTimeBody,
  ): Promise<{ scheduleId: string }> {
    const existing = await ptRepository.findScheduleById(scheduleId);
    if (!existing) {
      throw new AppError(404, 'SCHEDULE_NOT_FOUND', `Không tìm thấy ca làm việc ${scheduleId}`);
    }
    if (user.role === ROLES.PERSONAL_TRAINER && existing.staffId !== user.userId) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn chỉ được chỉnh sửa ca làm việc của chính mình');
    }
    if (user.role !== ROLES.HEADQUARTERS && user.branchId && existing.branchId !== user.branchId) {
      throw new AppError(403, 'BRANCH_ACCESS_DENIED', 'Không thể chỉnh sửa ca làm việc chi nhánh khác');
    }

    const branch = await ptRepository.getBranchHours(existing.branchId);
    if (branch && (body.startTime < branch.openTime || body.endTime > branch.closeTime)) {
      throw new AppError(
        400,
        'OUTSIDE_BRANCH_HOURS',
        `Ca làm việc phải nằm trong giờ mở cửa chi nhánh (${branch.openTime} – ${branch.closeTime})`,
      );
    }

    const overlapping = await ptRepository.hasOverlappingSchedule({
      staffId: existing.staffId,
      branchId: existing.branchId,
      dayOfWeek: body.dayOfWeek,
      startTime: body.startTime,
      endTime: body.endTime,
      excludeScheduleId: scheduleId,
    });
    if (overlapping) {
      throw new AppError(409, 'SCHEDULE_OVERLAP', 'Ca làm việc bị trùng giờ với ca đã đăng ký');
    }

    await ptRepository.updateScheduleTime({
      scheduleId,
      dayOfWeek: body.dayOfWeek,
      startTime: body.startTime,
      endTime: body.endTime,
    });
    return { scheduleId };
  },

  async deleteSchedule(user: AuthUser, scheduleId: string): Promise<void> {
    const existing = await ptRepository.findScheduleById(scheduleId);
    if (!existing) {
      throw new AppError(404, 'SCHEDULE_NOT_FOUND', `Không tìm thấy ca làm việc ${scheduleId}`);
    }
    if (user.role === ROLES.PERSONAL_TRAINER && existing.staffId !== user.userId) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn chỉ được xóa ca làm việc của chính mình');
    }
    if (user.role !== ROLES.HEADQUARTERS && user.branchId && existing.branchId !== user.branchId) {
      throw new AppError(403, 'BRANCH_ACCESS_DENIED', 'Không thể xóa ca làm việc của chi nhánh khác');
    }
    await ptRepository.deleteSchedule(scheduleId);
  },

  async getBranchBoard(
    user: AuthUser,
    query: ListAppointmentsQuery,
  ): Promise<PtBranchBoardResponseDto> {
    const branchId = resolveBranchId(user, query.branchId);
    const branch = await ptRepository.getBranchHours(branchId);
    if (!branch) {
      throw new AppError(404, 'BRANCH_NOT_FOUND', `Branch ${branchId} not found`);
    }

    const today = toIsoDate(new Date());
    const fromDate = query.from ?? today;
    const toDate = query.to ?? fromDate;

    const [trainers, schedules, allInRange, filteredItems] = await Promise.all([
      ptRepository.listBranchTrainers(branchId),
      ptRepository.listBranchActiveSchedules(branchId),
      ptRepository.listAppointments({
        branchId,
        staffId: query.staffId,
        fromDate,
        toDate,
        status: 'all',
        search: query.search,
      }),
      query.status === 'all'
        ? Promise.resolve(null)
        : ptRepository.listAppointments({
            branchId,
            staffId: query.staffId,
            fromDate,
            toDate,
            status: query.status,
            search: query.search,
          }),
    ]);

    return {
      branchId: branch.branchId,
      branchName: branch.branchName,
      openTime: branch.openTime,
      closeTime: branch.closeTime,
      from: fromDate,
      to: toDate,
      summary: {
        total: allInRange.length,
        upcoming: allInRange.filter((a) => a.status === 'Đã đặt').length,
        completed: allInRange.filter((a) => a.status === 'Đã hoàn thành').length,
        cancelled: allInRange.filter((a) => a.status === 'Hủy').length,
      },
      trainers,
      schedules,
      items: filteredItems ?? allInRange,
    };
  },

  async listAppointments(
    user: AuthUser,
    query: ListAppointmentsQuery,
  ): Promise<PtAppointmentsResponseDto> {
    const branchId = resolveBranchId(user, query.branchId);
    const staffId = user.role === ROLES.PERSONAL_TRAINER ? user.userId : query.staffId;
    const defaults = getCurrentWeekRange();
    const fromDate = query.from ?? defaults.from;
    const toDate = query.to ?? defaults.to;

    const [allInRange, filteredItems, schedules] = await Promise.all([
      ptRepository.listAppointments({
        branchId,
        staffId,
        fromDate,
        toDate,
        status: 'all',
      }),
      query.status === 'all'
        ? Promise.resolve(null)
        : ptRepository.listAppointments({
            branchId,
            staffId,
            fromDate,
            toDate,
            status: query.status,
          }),
      staffId
        ? ptRepository.listSchedules({ branchId, staffId, activeOnly: true })
        : Promise.resolve([]),
    ]);

    const items = filteredItems ?? allInRange;

    return {
      from: fromDate,
      to: toDate,
      summary: {
        total: allInRange.length,
        upcoming: allInRange.filter((a) => a.status === 'Đã đặt').length,
        completed: allInRange.filter((a) => a.status === 'Đã hoàn thành').length,
        cancelled: allInRange.filter((a) => a.status === 'Hủy').length,
      },
      schedules,
      items,
    };
  },

  async createAppointment(
    user: AuthUser,
    body: CreateAppointmentBody,
  ): Promise<{ appointmentId: string }> {
    const memberId =
      user.role === ROLES.MEMBER ? (user.memberId ?? user.userId) : body.memberId;
    if (user.role === ROLES.MEMBER && body.memberId && body.memberId !== memberId) {
      throw new AppError(403, 'FORBIDDEN', 'Hội viên chỉ được đặt lịch hẹn cho chính mình');
    }
    const branchId = resolveBranchId(user, body.branchId);
    const staffId = resolveStaffId(user, body.staffId);

    const appointmentId = generateEntityId('LHPT', 20);

    await ptRepository.createAppointment({
      appointmentId,
      memberId,
      staffId,
      branchId,
      sessionDate: body.sessionDate,
      startTime: body.startTime,
      endTime: body.endTime,
    });

    return { appointmentId };
  },

  async updateAppointmentStatus(
    user: AuthUser,
    appointmentId: string,
    body: UpdateAppointmentStatusBody,
  ): Promise<{ appointmentId: string; status: string }> {
    const existing = await ptRepository.findAppointmentById(appointmentId);
    if (!existing) {
      throw new AppError(404, 'APPOINTMENT_NOT_FOUND', `Không tìm thấy lịch hẹn ${appointmentId}`);
    }
    if (user.role === ROLES.PERSONAL_TRAINER && existing.staffId !== user.userId) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn chỉ được cập nhật lịch dạy của chính mình');
    }
    if (user.role !== ROLES.HEADQUARTERS && user.branchId && existing.branchId !== user.branchId) {
      throw new AppError(403, 'BRANCH_ACCESS_DENIED', 'Không thể cập nhật lịch hẹn chi nhánh khác');
    }

    await ptRepository.updateAppointmentStatus(appointmentId, body.status);
    return { appointmentId, status: body.status };
  },

  async rescheduleAppointment(
    user: AuthUser,
    appointmentId: string,
    body: RescheduleAppointmentBody,
  ): Promise<{ appointmentId: string }> {
    const existing = await ptRepository.findAppointmentById(appointmentId);
    if (!existing) {
      throw new AppError(404, 'APPOINTMENT_NOT_FOUND', `Không tìm thấy lịch hẹn ${appointmentId}`);
    }
    if (user.role === ROLES.PERSONAL_TRAINER && existing.staffId !== user.userId) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn chỉ được dời lịch dạy của chính mình');
    }
    if (user.role !== ROLES.HEADQUARTERS && user.branchId && existing.branchId !== user.branchId) {
      throw new AppError(403, 'BRANCH_ACCESS_DENIED', 'Không thể dời lịch hẹn chi nhánh khác');
    }

    await ptRepository.rescheduleAppointment({
      appointmentId,
      branchId: existing.branchId,
      staffId: existing.staffId,
      sessionDate: body.sessionDate,
      startTime: body.startTime,
      endTime: body.endTime,
    });
    return { appointmentId };
  },

  async getTrainerRatingsStats(
    user: AuthUser,
    query: PtStatsQuery,
  ): Promise<PtRatingsStatsResponseDto> {
    const staffId = resolveStaffId(user, query.staffId);
    if (user.role === ROLES.BRANCH_MANAGER && user.branchId) {
      const branchTrainers = await ptRepository.listBranchTrainers(user.branchId);
      if (!branchTrainers.some((t) => t.staffId === staffId)) {
        throw new AppError(403, 'BRANCH_ACCESS_DENIED', 'HLV không thuộc chi nhánh của bạn');
      }
    }
    const now = new Date();
    const month = query.month ?? now.getMonth() + 1;
    const year = query.year ?? now.getFullYear();

    const [stats, reviews] = await Promise.all([
      ptRepository.getTrainerMonthlyStats({ staffId, month, year }),
      ptRepository.listTrainerReviews({
        staffId,
        month,
        year,
        stars: query.stars,
        sort: query.sort,
        page: query.page,
        pageSize: query.pageSize,
      }),
    ]);

    return {
      month,
      year,
      kpis: {
        completedSessions: stats.completedSessions,
        totalTrainingHours: stats.totalTrainingHours,
        avgRating: stats.avgRating,
        totalReviews: stats.totalReviews,
      },
      weeklySessions: stats.weeklySessions,
      ratingBreakdown: stats.ratingBreakdown,
      reviews: {
        items: reviews.items,
        total: reviews.total,
        page: query.page,
        pageSize: query.pageSize,
        totalPages: Math.max(1, Math.ceil(reviews.total / query.pageSize)),
      },
    };
  },
};
