import { z } from 'zod';
import { ROLES } from '../../types/roles.js';

export const loginSchema = z.object({
  identifier: z.string().trim().min(2, 'Identifier is required'),
  password: z.string().min(4, 'Password is required'),
  role: z.enum([
    ROLES.MEMBER,
    ROLES.FRONT_DESK,
    ROLES.PERSONAL_TRAINER,
    ROLES.BRANCH_MANAGER,
    ROLES.HEADQUARTERS,
    ROLES.KIOSK,
  ]),
  branchId: z.string().trim().min(1).optional(),
});

