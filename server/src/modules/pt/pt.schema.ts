import { z } from 'zod';

const timeHmRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const listSchedulesQuerySchema = z.object({
  branchId: z.string().trim().min(1).max(10).optional(),
  staffId: z.string().trim().min(1).max(15).optional(),
});

export const createScheduleBodySchema = z
  .object({
    branchId: z.string().trim().min(1).max(10).optional(),
    staffId: z.string().trim().min(1).max(15).optional(),
    dayOfWeek: z.coerce.number().int().min(2).max(8),
    startTime: z.string().regex(timeHmRegex, 'Giờ bắt đầu phải có dạng HH:mm'),
    endTime: z.string().regex(timeHmRegex, 'Giờ kết thúc phải có dạng HH:mm'),
  })
  .superRefine((data, ctx) => {
    if (data.endTime <= data.startTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endTime'],
        message: 'Giờ kết thúc phải sau giờ bắt đầu',
      });
    }
  });

export const scheduleIdParamsSchema = z.object({
  scheduleId: z.string().trim().min(1).max(20),
});

export const updateScheduleStatusBodySchema = z.object({
  status: z.enum(['Đang áp dụng', 'Ngừng áp dụng']),
});

export const updateScheduleTimeBodySchema = z
  .object({
    dayOfWeek: z.coerce.number().int().min(2).max(8),
    startTime: z.string().regex(timeHmRegex, 'Giờ bắt đầu phải có dạng HH:mm'),
    endTime: z.string().regex(timeHmRegex, 'Giờ kết thúc phải có dạng HH:mm'),
  })
  .superRefine((data, ctx) => {
    if (data.endTime <= data.startTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endTime'],
        message: 'Giờ kết thúc phải sau giờ bắt đầu',
      });
    }
  });

export const listAppointmentsQuerySchema = z.object({
  branchId: z.string().trim().min(1).max(10).optional(),
  staffId: z.string().trim().min(1).max(15).optional(),
  from: z.string().regex(isoDateRegex).optional(),
  to: z.string().regex(isoDateRegex).optional(),
  status: z.enum(['all', 'Đã đặt', 'Đã hoàn thành', 'Hủy']).default('all'),
  search: z.string().trim().max(100).optional(),
});

export const createAppointmentBodySchema = z
  .object({
    branchId: z.string().trim().min(1).max(10).optional(),
    memberId: z.string().trim().min(1).max(15),
    staffId: z.string().trim().min(1).max(15).optional(),
    sessionDate: z.string().regex(isoDateRegex),
    startTime: z.string().regex(timeHmRegex),
    endTime: z.string().regex(timeHmRegex),
  })
  .superRefine((data, ctx) => {
    if (data.endTime <= data.startTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endTime'],
        message: 'Giờ kết thúc phải sau giờ bắt đầu',
      });
    }
  });

export const appointmentIdParamsSchema = z.object({
  appointmentId: z.string().trim().min(1).max(20),
});

export const updateAppointmentStatusBodySchema = z.object({
  status: z.enum(['Đã hoàn thành', 'Hủy']),
});

export const rescheduleAppointmentBodySchema = z
  .object({
    sessionDate: z.string().regex(isoDateRegex, 'Ngày tập phải có dạng YYYY-MM-DD'),
    startTime: z.string().regex(timeHmRegex, 'Giờ bắt đầu phải có dạng HH:mm'),
    endTime: z.string().regex(timeHmRegex, 'Giờ kết thúc phải có dạng HH:mm'),
  })
  .superRefine((data, ctx) => {
    if (data.endTime <= data.startTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endTime'],
        message: 'Giờ kết thúc phải sau giờ bắt đầu',
      });
    }
  });

export const ptStatsQuerySchema = z.object({
  branchId: z.string().trim().min(1).max(10).optional(),
  staffId: z.string().trim().min(1).max(15).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  stars: z.coerce.number().int().min(1).max(5).optional(),
  sort: z.enum(['newest', 'oldest', 'highest', 'lowest']).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(5),
});

export type ListSchedulesQuery = z.infer<typeof listSchedulesQuerySchema>;
export type CreateScheduleBody = z.infer<typeof createScheduleBodySchema>;
export type UpdateScheduleStatusBody = z.infer<typeof updateScheduleStatusBodySchema>;
export type UpdateScheduleTimeBody = z.infer<typeof updateScheduleTimeBodySchema>;
export type ListAppointmentsQuery = z.infer<typeof listAppointmentsQuerySchema>;
export type CreateAppointmentBody = z.infer<typeof createAppointmentBodySchema>;
export type UpdateAppointmentStatusBody = z.infer<typeof updateAppointmentStatusBodySchema>;
export type RescheduleAppointmentBody = z.infer<typeof rescheduleAppointmentBodySchema>;
export type PtStatsQuery = z.infer<typeof ptStatsQuerySchema>;
