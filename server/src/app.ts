import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import { legacyBranchRouter } from './routes/legacyBranch.routes.js';
import { apiRouter } from './routes/index.js';
import { AppError } from './utils/appError.js';

export function resolveAllowedCorsOrigins(): string[] {
  const configured = env.CORS_ORIGIN.split(',')
    .map((o) => o.trim())
    .filter((o) => Boolean(o) && o !== '*');

  if (env.NODE_ENV === 'production') {
    return configured;
  }

  return Array.from(
    new Set([...configured, 'http://127.0.0.1:5173', 'http://localhost:5173']),
  );
}

export function createApp() {
  const app = express();
  const allowedOrigins = resolveAllowedCorsOrigins();

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        // Allow non-browser clients (no Origin header)
        if (!origin) {
          callback(null, true);
          return;
        }
        if (allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new AppError(403, 'CORS_FORBIDDEN', 'Origin không được phép truy cập'));
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  app.use('/api/v1', apiRouter);
  app.use('/api/branch', legacyBranchRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
