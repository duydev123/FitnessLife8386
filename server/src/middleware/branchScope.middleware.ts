import type { NextFunction, Request, Response } from 'express';
import { BRANCH_SCOPED_ROLES, ROLES } from '../types/roles.js';
import { AppError } from '../utils/appError.js';

/**
 * Enforces branch-level access control for branch-scoped roles.
 * Headquarters has cross-branch access; Members are scoped by userId in service/repository queries.
 */
export function requireBranchScope(
  paramKey = 'branchId',
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const user = req.user;
    if (!user) {
      next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
      return;
    }

    if (user.role === ROLES.HEADQUARTERS || !BRANCH_SCOPED_ROLES.includes(user.role)) {
      next();
      return;
    }

    if (!user.branchId) {
      next(new AppError(403, 'BRANCH_CONTEXT_MISSING', 'Branch assignment is required for this role'));
      return;
    }

    const requestedBranch =
      (req.params[paramKey] as string | undefined) ??
      (req.query[paramKey] as string | undefined) ??
      (typeof req.body === 'object' && req.body !== null
        ? ((req.body as Record<string, unknown>)[paramKey] as string | undefined)
        : undefined);

    if (requestedBranch && requestedBranch !== user.branchId) {
      next(
        new AppError(
          403,
          'BRANCH_ACCESS_DENIED',
          'You do not have access to data outside your assigned branch',
        ),
      );
      return;
    }

    next();
  };
}

