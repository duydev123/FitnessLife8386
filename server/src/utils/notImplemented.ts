import type { RequestHandler } from 'express';
import { AppError } from './appError.js';

export function notImplementedHandler(moduleName: string): RequestHandler {
  return (_req, _res, next) => {
    next(
      new AppError(
        501,
        'NOT_IMPLEMENTED',
        `Module "${moduleName}" is scaffolded and awaiting Phase 2+ implementation`,
      ),
    );
  };
}

