import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import type { AuthUser } from '../types/auth.types.js';
import { ALL_ROLES, type UserRole } from '../types/roles.js';
import { AppError } from '../utils/appError.js';

interface JwtPayload {
  sub?: string;
  accountId?: string;
  memberId?: string;
  staffId?: string;
  role?: string;
  branchId?: string;
  displayName?: string;
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError(401, 'UNAUTHORIZED', 'Missing or invalid authorization token'));
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    next(new AppError(401, 'UNAUTHORIZED', 'Authorization token is empty'));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    if (!decoded.sub || !decoded.role || !ALL_ROLES.includes(decoded.role as UserRole)) {
      next(new AppError(401, 'INVALID_TOKEN', 'Token payload is invalid'));
      return;
    }

    const user: AuthUser = {
      userId: decoded.sub,
      accountId: decoded.accountId,
      memberId: decoded.memberId,
      staffId: decoded.staffId,
      role: decoded.role as UserRole,
      branchId: decoded.branchId,
      displayName: decoded.displayName,
    };

    req.user = user;
    next();
  } catch {
    next(new AppError(401, 'INVALID_TOKEN', 'Authorization token is invalid or expired'));
  }
}
