import { Router } from 'express';
import { requireAuth } from '../../middleware/auth.middleware.js';
import { requireBranchScope } from '../../middleware/branchScope.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { ROLES } from '../../types/roles.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ptController } from './pt.controller.js';
import {
  appointmentIdParamsSchema,
  createAppointmentBodySchema,
  createScheduleBodySchema,
  listAppointmentsQuerySchema,
  listSchedulesQuerySchema,
  ptStatsQuerySchema,
  rescheduleAppointmentBodySchema,
  scheduleIdParamsSchema,
  updateAppointmentStatusBodySchema,
  updateScheduleStatusBodySchema,
  updateScheduleTimeBodySchema,
} from './pt.schema.js';

export const ptRouter = Router();

ptRouter.use(requireAuth, requireBranchScope('branchId'));

ptRouter.get(
  '/schedules',
  requireRole(ROLES.PERSONAL_TRAINER, ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ query: listSchedulesQuerySchema }),
  asyncHandler(ptController.listSchedules),
);

ptRouter.post(
  '/schedules',
  requireRole(ROLES.PERSONAL_TRAINER, ROLES.BRANCH_MANAGER),
  validateRequest({ body: createScheduleBodySchema }),
  asyncHandler(ptController.createSchedule),
);

ptRouter.patch(
  '/schedules/:scheduleId',
  requireRole(ROLES.PERSONAL_TRAINER, ROLES.BRANCH_MANAGER),
  validateRequest({ params: scheduleIdParamsSchema, body: updateScheduleStatusBodySchema }),
  asyncHandler(ptController.updateScheduleStatus),
);

ptRouter.patch(
  '/schedules/:scheduleId/time',
  requireRole(ROLES.PERSONAL_TRAINER, ROLES.BRANCH_MANAGER),
  validateRequest({ params: scheduleIdParamsSchema, body: updateScheduleTimeBodySchema }),
  asyncHandler(ptController.updateScheduleTime),
);

ptRouter.delete(
  '/schedules/:scheduleId',
  requireRole(ROLES.PERSONAL_TRAINER, ROLES.BRANCH_MANAGER),
  validateRequest({ params: scheduleIdParamsSchema }),
  asyncHandler(ptController.deleteSchedule),
);

ptRouter.get(
  '/branch-board',
  requireRole(ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ query: listAppointmentsQuerySchema }),
  asyncHandler(ptController.getBranchBoard),
);

ptRouter.get(
  '/appointments',
  requireRole(ROLES.PERSONAL_TRAINER, ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ query: listAppointmentsQuerySchema }),
  asyncHandler(ptController.listAppointments),
);

ptRouter.post(
  '/appointments',
  requireRole(ROLES.MEMBER, ROLES.FRONT_DESK, ROLES.PERSONAL_TRAINER),
  validateRequest({ body: createAppointmentBodySchema }),
  asyncHandler(ptController.createAppointment),
);

ptRouter.patch(
  '/appointments/:appointmentId/status',
  requireRole(ROLES.PERSONAL_TRAINER, ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER),
  validateRequest({
    params: appointmentIdParamsSchema,
    body: updateAppointmentStatusBodySchema,
  }),
  asyncHandler(ptController.updateAppointmentStatus),
);

ptRouter.patch(
  '/appointments/:appointmentId/reschedule',
  requireRole(ROLES.PERSONAL_TRAINER, ROLES.FRONT_DESK, ROLES.BRANCH_MANAGER),
  validateRequest({
    params: appointmentIdParamsSchema,
    body: rescheduleAppointmentBodySchema,
  }),
  asyncHandler(ptController.rescheduleAppointment),
);

ptRouter.get(
  '/stats',
  requireRole(ROLES.PERSONAL_TRAINER, ROLES.BRANCH_MANAGER, ROLES.HEADQUARTERS),
  validateRequest({ query: ptStatsQuerySchema }),
  asyncHandler(ptController.getStats),
);
