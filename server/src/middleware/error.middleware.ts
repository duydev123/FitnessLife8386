import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import type { ApiErrorResponse } from '../types/api.types.js';
import { AppError } from '../utils/appError.js';
import { logger } from '../utils/logger.js';

interface PgDatabaseError {
  code?: string;
  constraint?: string;
  detail?: string;
  message?: string;
}

function mapPostgresError(err: PgDatabaseError): AppError | null {
  switch (err.code) {
    case '23505':
      return new AppError(409, 'DUPLICATE_RECORD', 'Record violates unique constraint', {
        constraint: err.constraint,
      });
    case '23503':
      return new AppError(400, 'FOREIGN_KEY_VIOLATION', 'Referenced record does not exist', {
        constraint: err.constraint,
      });
    case '23514':
      return new AppError(400, 'CHECK_CONSTRAINT_VIOLATION', 'Input violates database business rule', {
        constraint: err.constraint,
      });
    case 'P0002':
      return new AppError(404, 'NOT_FOUND', err.message ?? 'Record not found');
    case 'P0001':
    case '22023':
    case '22004':
      return new AppError(400, 'BUSINESS_RULE_VIOLATION', err.message ?? 'Input violates database business rule');
    default:
      return null;
  }
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(404, 'NOT_FOUND', `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response<ApiErrorResponse>,
  _next: NextFunction,
): void {
  if (err instanceof AggregateError) {
    res.status(503).json({
      success: false,
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message: 'Database is unavailable',
      },
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: err.flatten(),
      },
    });
    return;
  }

  if (typeof err === 'object' && err !== null && 'code' in err) {
    const mapped = mapPostgresError(err as PgDatabaseError);
    if (mapped) {
      res.status(mapped.statusCode).json({
        success: false,
        error: {
          code: mapped.code,
          message: mapped.message,
          ...(mapped.details !== undefined ? { details: mapped.details } : {}),
        },
      });
      return;
    }
  }

  logger.error('Unhandled server error', err);
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: env.NODE_ENV === 'production' ? 'An unexpected error occurred' : String(err),
    },
  });
}

