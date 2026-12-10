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

function mapBusinessException(message: string): AppError {
  const lower = message.toLowerCase();
  if (
    lower.includes('đầy') ||
    lower.includes('đã có lịch') ||
    lower.includes('trùng') ||
    lower.includes('đã check-in') ||
    lower.includes('chưa check-out') ||
    lower.includes('đã thanh toán') ||
    lower.includes('đã hủy')
  ) {
    return new AppError(409, 'BUSINESS_CONFLICT', message);
  }
  if (
    lower.includes('hết hạn') ||
    lower.includes('tạm ngưng') ||
    lower.includes('không đủ') ||
    lower.includes('hết buổi') ||
    lower.includes('ngoài giờ') ||
    lower.includes('quá khứ') ||
    lower.includes('không hợp lệ') ||
    lower.includes('chưa đến giờ') ||
    lower.includes('không tìm thấy')
  ) {
    return new AppError(422, 'BUSINESS_RULE_VIOLATION', message);
  }
  return new AppError(400, 'BUSINESS_RULE_VIOLATION', message);
}

function mapPostgresError(err: PgDatabaseError): AppError | null {
  switch (err.code) {
    case '23505':
      return new AppError(409, 'DUPLICATE_RECORD', 'Dữ liệu bị trùng lặp với bản ghi hiện có.');
    case '23503':
      return new AppError(400, 'FOREIGN_KEY_VIOLATION', 'Dữ liệu tham chiếu không tồn tại.');
    case '23514':
      return new AppError(400, 'CHECK_CONSTRAINT_VIOLATION', 'Dữ liệu vi phạm ràng buộc nghiệp vụ.');
    case 'P0002':
      return new AppError(404, 'NOT_FOUND', err.message ?? 'Không tìm thấy bản ghi.');
    case '22023':
    case '22004':
      return new AppError(400, 'BUSINESS_RULE_VIOLATION', err.message ?? 'Dữ liệu vi phạm ràng buộc nghiệp vụ.');
    case 'P0001':
      return mapBusinessException(
        err.message?.trim() || 'Thao tác vi phạm quy tắc nghiệp vụ hệ thống.',
      );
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
        message: 'Hệ thống cơ sở dữ liệu tạm thời không khả dụng.',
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
        message: 'Dữ liệu đầu vào không hợp lệ.',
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
      message:
        env.NODE_ENV === 'production'
          ? 'Đã xảy ra lỗi hệ thống không mong muốn.'
          : 'Đã xảy ra lỗi máy chủ nội bộ.',
    },
  });
}
