import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const DEV_JWT_FALLBACK = 'dev-only-jwt-secret-change-me';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    CORS_ORIGIN: z.string().default('http://localhost:5173'),
    DATABASE_URL: z.string().optional(),
    AUTH_DATABASE_URL: z.string().optional(),
    PGHOST: z.string().default('localhost'),
    PGPORT: z.coerce.number().int().positive().default(5432),
    PGDATABASE: z.string().default('fitlife_hub'),
    PGUSER: z.string().default('postgres'),
    PGPASSWORD: z.string().default(''),
    HQ_DATABASE_URL: z.string().optional(),
    HQ_PGHOST: z.string().optional(),
    HQ_PGPORT: z.coerce.number().int().positive().optional(),
    HQ_PGDATABASE: z.string().optional(),
    HQ_PGUSER: z.string().optional(),
    HQ_PGPASSWORD: z.string().optional(),
    JWT_SECRET: z.string().min(8).default(DEV_JWT_FALLBACK),
    QR_SIGNING_SECRET: z.string().min(16).optional(),
    JWT_EXPIRES_IN: z.string().default('8h'),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(7),
    GOOGLE_CLIENT_ID: z.string().optional(),
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().positive().default(587),
    SMTP_SECURE: z
      .string()
      .optional()
      .transform((v) => v?.trim().toLowerCase() === 'true'),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    SMTP_FROM: z.string().default('FitnessLife <no-reply@fitnesslife.local>'),
    VNPAY_WEBHOOK_SECRET: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production' && data.JWT_SECRET === DEV_JWT_FALLBACK) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['JWT_SECRET'],
        message: 'JWT_SECRET must be explicitly configured in production',
      });
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
