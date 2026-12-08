import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import { legacyBranchRouter } from './routes/legacyBranch.routes.js';
import { apiRouter } from './routes/index.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: [env.CORS_ORIGIN, 'http://127.0.0.1:5173', 'http://localhost:5173'],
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

