import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/appError.js';

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 5_000;

function consumeBucket(key: string, maxRequests: number, windowMs: number, now: number): number | null {
  if (buckets.size >= MAX_BUCKETS) {
    for (const [k, v] of buckets.entries()) {
      if (now >= v.resetAt) buckets.delete(k);
    }
  }
  const existing = buckets.get(key);
  if (!existing || now >= existing.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }

  if (existing.count >= maxRequests) {
    return Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
  }

  existing.count += 1;
  return null;
}

export function clearAuthRateLimitBuckets(): void {
  buckets.clear();
}

export interface AuthRateLimitOptions {
  name: string;
  ipMax: number;
  windowMs: number;
  accountField?: 'identifier' | 'email' | 'maThietBi';
  accountMax?: number;
}

export function createAuthRateLimiter(options: AuthRateLimitOptions) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    // Use req.ip (respects Express 'trust proxy' setting instead of raw X-Forwarded-For)
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const ipRetry = consumeBucket(`ip:${options.name}:${ip}`, options.ipMax, options.windowMs, now);
    if (ipRetry !== null) {
      res.setHeader('Retry-After', String(ipRetry));
      next(
        new AppError(
          429,
          'RATE_LIMIT_EXCEEDED',
          'Quá nhiều yêu cầu xác thực từ địa chỉ này. Vui lòng thử lại sau ít phút.',
        ),
      );
      return;
    }

    if (options.accountField && options.accountMax && req.body && typeof req.body === 'object') {
      const rawVal = (req.body as Record<string, unknown>)[options.accountField];
      if (typeof rawVal === 'string' && rawVal.trim()) {
        const acctKey = `acct:${options.name}:${rawVal.trim().toLowerCase()}`;
        const acctRetry = consumeBucket(acctKey, options.accountMax, options.windowMs, now);
        if (acctRetry !== null) {
          res.setHeader('Retry-After', String(acctRetry));
          next(
            new AppError(
              429,
              'RATE_LIMIT_EXCEEDED',
              'Tài khoản này đã vượt quá số lần thử cho phép. Vui lòng thử lại sau ít phút.',
            ),
          );
          return;
        }
      }
    }

    next();
  };
}

export const authRateLimiters = {
  login: createAuthRateLimiter({
    name: 'login',
    ipMax: 20,
    windowMs: 60_000,
    accountField: 'identifier',
    accountMax: 8,
  }),
  register: createAuthRateLimiter({
    name: 'register',
    ipMax: 8,
    windowMs: 15 * 60_000,
  }),
  forgotPassword: createAuthRateLimiter({
    name: 'forgot_password',
    ipMax: 6,
    windowMs: 15 * 60_000,
    accountField: 'email',
    accountMax: 4,
  }),
  resetPassword: createAuthRateLimiter({
    name: 'reset_password',
    ipMax: 8,
    windowMs: 15 * 60_000,
  }),
  verifyEmail: createAuthRateLimiter({
    name: 'verify_email',
    ipMax: 15,
    windowMs: 15 * 60_000,
  }),
  refresh: createAuthRateLimiter({
    name: 'refresh',
    ipMax: 40,
    windowMs: 60_000,
  }),
  kioskLogin: createAuthRateLimiter({
    name: 'kiosk_login',
    ipMax: 15,
    windowMs: 60_000,
    accountField: 'maThietBi',
    accountMax: 8,
  }),
};

