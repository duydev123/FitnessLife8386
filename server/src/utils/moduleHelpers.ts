import crypto from 'node:crypto';
import type { AuthUser } from '../types/auth.types.js';
import { ROLES } from '../types/roles.js';
import { AppError } from './appError.js';

export function resolveBranchId(user: AuthUser, queryBranchId?: string): string {
  if (user.role === ROLES.HEADQUARTERS) {
    if (!queryBranchId) {
      throw new AppError(400, 'BRANCH_ID_REQUIRED', 'branchId is required');
    }
    return queryBranchId;
  }
  if (!user.branchId) {
    throw new AppError(403, 'BRANCH_CONTEXT_MISSING', 'Branch assignment is required');
  }
  return user.branchId;
}

export function generateEntityId(prefix: string, maxLength = 20): string {
  const timePart = Date.now().toString(36).slice(-6).toUpperCase();
  const randPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}_${timePart}${randPart}`.slice(0, maxLength);
}

export function toIsoDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
