export type ScheduleStatus = 'Đang áp dụng' | 'Ngừng áp dụng';
export type AppointmentStatus = 'Đã đặt' | 'Đã hoàn thành' | 'Hủy';

export interface PtScheduleItemDto {
  scheduleId: string;
  staffId: string;
  branchId: string;
  dayOfWeek: number; // 2 = Mon .. 8 = Sun
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationHours: number;
  status: ScheduleStatus;
}

export interface PtSchedulesResponseDto {
  branchId: string;
  branchName: string;
  openTime: string;
  closeTime: string;
  summary: {
    workingDaysCount: number;
    totalShiftsCount: number;
    totalWeeklyHours: number;
  };
  items: PtScheduleItemDto[];
}

export interface PtAppointmentItemDto {
  appointmentId: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  staffId: string;
  staffName: string;
  branchId: string;
  subscriptionId: string | null;
  packageName: string | null;
  sessionDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  status: AppointmentStatus;
  rating: number | null;
  comment: string | null;
}

export interface PtAppointmentsResponseDto {
  from: string;
  to: string;
  summary: {
    total: number;
    upcoming: number;
    completed: number;
    cancelled: number;
  };
  schedules: PtScheduleItemDto[];
  items: PtAppointmentItemDto[];
}

export interface PtBranchTrainerDto {
  staffId: string;
  fullName: string;
  phone: string;
  email: string | null;
}

export interface PtBranchBoardResponseDto {
  branchId: string;
  branchName: string;
  openTime: string;
  closeTime: string;
  from: string;
  to: string;
  summary: {
    total: number;
    upcoming: number;
    completed: number;
    cancelled: number;
  };
  trainers: PtBranchTrainerDto[];
  schedules: PtScheduleItemDto[];
  items: PtAppointmentItemDto[];
}

export interface PtWeeklySessionsPointDto {
  weekLabel: string; // Tuần 1 .. Tuần 5
  sessions: number;
}

export interface PtRatingBreakdownItemDto {
  stars: number; // 5..1
  count: number;
}

export interface PtReviewItemDto {
  appointmentId: string;
  memberId: string;
  memberName: string;
  sessionDate: string;
  rating: number;
  comment: string | null;
}

export interface PtRatingsStatsResponseDto {
  month: number;
  year: number;
  kpis: {
    completedSessions: number;
    totalTrainingHours: number;
    avgRating: number | null;
    totalReviews: number;
  };
  weeklySessions: PtWeeklySessionsPointDto[];
  ratingBreakdown: PtRatingBreakdownItemDto[];
  reviews: {
    items: PtReviewItemDto[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}
