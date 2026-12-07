import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';
import { AppError } from '../utils/appError.js';

interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export function validateRequest(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        next(new AppError(400, 'VALIDATION_ERROR', 'Invalid route parameters', result.error.flatten()));
        return;
      }
      req.params = result.data as Record<string, string>;
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        next(new AppError(400, 'VALIDATION_ERROR', 'Invalid query parameters', result.error.flatten()));
        return;
      }
      req.query = result.data as Request['query'];
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        next(new AppError(400, 'VALIDATION_ERROR', 'Invalid request body', result.error.flatten()));
        return;
      }
      req.body = result.data;
    }

    next();
  };
}

