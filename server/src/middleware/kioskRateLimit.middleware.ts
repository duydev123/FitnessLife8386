import type { NextFunction, Request, Response } from 'express';
import { ROLES } from '../types/roles.js';
import { AppError } from '../utils/appError.js';

const WINDOW_MS = 10_000;
const MAX_REQUESTS_PER_WINDOW = 25;
const REPLAY_COOLDOWN_MS = 1_500;

const windowHits = new Map<string, number[]>();
const recentMemberAction = new Map<string, number>();

export function kioskRateLimit(req: Request, _res: Response, next: NextFunction): void {
  const user = req.user;
  if (!user || user.role !== ROLES.KIOSK) {
    next();
    return;
  }

  const now = Date.now();
  if (recentMemberAction.size >= 2_000) {
    for (const [k, ts] of recentMemberAction.entries()) {
      if (now - ts >= REPLAY_COOLDOWN_MS) recentMemberAction.delete(k);
    }
  }
  const deviceKey = `${user.userId}:${user.branchId ?? 'unknown'}`;
  const hits = (windowHits.get(deviceKey) ?? []).filter((ts) => now - ts < WINDOW_MS);
  if (hits.length >= MAX_REQUESTS_PER_WINDOW) {
    next(
      new AppError(
        429,
        'RATE_LIMIT_EXCEEDED',
        'Thiết bị Kiosk gửi quá nhiều yêu cầu liên tiếp, vui lòng thử lại sau vài giây',
      ),
    );
    return;
  }
  hits.push(now);
  windowHits.set(deviceKey, hits);

  const memberId =
    typeof req.body === 'object' && req.body !== null
      ? String((req.body as Record<string, unknown>)['maHoiVien'] ?? '').trim()
      : '';
  if (memberId) {
    const actionKey = `${deviceKey}:${req.path}:${memberId}`;
    const lastTs = recentMemberAction.get(actionKey);
    if (lastTs && now - lastTs < REPLAY_COOLDOWN_MS) {
      next(
        new AppError(
          429,
          'DUPLICATE_SUBMISSION',
          'Yêu cầu đang được xử lý, vui lòng không quét lại quá nhanh',
        ),
      );
      return;
    }
    recentMemberAction.set(actionKey, now);
  }

  next();
}

