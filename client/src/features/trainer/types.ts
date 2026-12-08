export type ScheduleStatus = 'Đang áp dụng' | 'Ngừng áp dụng';
export type AppointmentStatus = 'Đã đặt' | 'Đã hoàn thành' | 'Hủy';

export interface PtScheduleItem {
  scheduleId: string;
  staffId: string;
  branchId: string;
  dayOfWeek: number; // 2 = Thứ Hai .. 8 = Chủ Nhật
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationHours: number;
  status: ScheduleStatus;
}

export interface PtSchedulesResponse {
  branchId: string;
  branchName: string;
  openTime: string;
  closeTime: string;
  summary: {
    workingDaysCount: number;
    totalShiftsCount: number;
    totalWeeklyHours: number;
  };
  items: PtScheduleItem[];
}

export interface PtAppointmentItem {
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

export interface PtAppointmentsResponse {
  from: string;
  to: string;
  summary: {
    total: number;
    upcoming: number;
    completed: number;
    cancelled: number;
  };
  schedules: PtScheduleItem[];
  items: PtAppointmentItem[];
}

export interface PtWeeklySessionsPoint {
  weekLabel: string;
  sessions: number;
}

export interface PtRatingBreakdownItem {
  stars: number;
  count: number;
}

export interface PtReviewItem {
  appointmentId: string;
  memberId: string;
  memberName: string;
  sessionDate: string;
  rating: number;
  comment: string | null;
}

export interface PtRatingsStatsResponse {
  month: number;
  year: number;
  kpis: {
    completedSessions: number;
    totalTrainingHours: number;
    avgRating: number | null;
    totalReviews: number;
  };
  weeklySessions: PtWeeklySessionsPoint[];
  ratingBreakdown: PtRatingBreakdownItem[];
  reviews: {
    items: PtReviewItem[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

export const DAY_OF_WEEK_LABELS: Record<number, string> = {
  2: 'Thứ Hai',
  3: 'Thứ Ba',
  4: 'Thứ Tư',
  5: 'Thứ Năm',
  6: 'Thứ Sáu',
  7: 'Thứ Bảy',
  8: 'Chủ Nhật',
};
