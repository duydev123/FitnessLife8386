import type { Request, Response } from 'express';
import { AppError } from '../../utils/appError.js';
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
import { ptService } from './pt.service.js';

export const ptController = {
  async listSchedules(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const query = req.query as unknown as ListSchedulesQuery;
    const data = await ptService.listSchedules(req.user, query);
    res.status(200).json({ success: true, data });
  },

  async createSchedule(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const body = req.body as CreateScheduleBody;
    const data = await ptService.createSchedule(req.user, body);
    res.status(201).json({ success: true, data });
  },

  async updateScheduleStatus(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const { scheduleId } = req.params as { scheduleId: string };
    const body = req.body as UpdateScheduleStatusBody;
    const data = await ptService.updateScheduleStatus(req.user, scheduleId, body);
    res.status(200).json({ success: true, data });
  },

  async updateScheduleTime(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const { scheduleId } = req.params as { scheduleId: string };
    const body = req.body as UpdateScheduleTimeBody;
    const data = await ptService.updateScheduleTime(req.user, scheduleId, body);
    res.status(200).json({ success: true, data });
  },

  async deleteSchedule(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const { scheduleId } = req.params as { scheduleId: string };
    await ptService.deleteSchedule(req.user, scheduleId);
    res.status(200).json({ success: true, data: { deleted: true } });
  },

  async getBranchBoard(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const query = req.query as unknown as ListAppointmentsQuery;
    const data = await ptService.getBranchBoard(req.user, query);
    res.status(200).json({ success: true, data });
  },

  async listAppointments(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const query = req.query as unknown as ListAppointmentsQuery;
    const data = await ptService.listAppointments(req.user, query);
    res.status(200).json({ success: true, data });
  },

  async createAppointment(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const body = req.body as CreateAppointmentBody;
    const data = await ptService.createAppointment(req.user, body);
    res.status(201).json({ success: true, data });
  },

  async updateAppointmentStatus(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const { appointmentId } = req.params as { appointmentId: string };
    const body = req.body as UpdateAppointmentStatusBody;
    const data = await ptService.updateAppointmentStatus(req.user, appointmentId, body);
    res.status(200).json({ success: true, data });
  },

  async rescheduleAppointment(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const { appointmentId } = req.params as { appointmentId: string };
    const body = req.body as RescheduleAppointmentBody;
    const data = await ptService.rescheduleAppointment(req.user, appointmentId, body);
    res.status(200).json({ success: true, data });
  },

  async getStats(req: Request, res: Response): Promise<void> {
    if (!req.user) throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    const query = req.query as unknown as PtStatsQuery;
    const data = await ptService.getTrainerRatingsStats(req.user, query);
    res.status(200).json({ success: true, data });
  },
};
