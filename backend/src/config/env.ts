import { z } from 'zod';
import dotenv from 'dotenv';
dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string(),
  DIRECT_URL: z.string().optional(),
  JWT_ACCESS_SECRET: z.string().default('apts-super-secret-access-key-2026'),
  JWT_REFRESH_SECRET: z.string().default('apts-super-secret-refresh-key-2026'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  CORSORIGIN: z.string().default('http://localhost:5173'),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().default('noreply@apts.edu'),
  UPLOAD_DIR: z.string().default('uploads'),
  MAX_FILE_SIZE: z.coerce.number().default(52428800),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  KHALTI_BASE_URL: z.string().default('https://dev.khalti.com/api/v2'),
  KHALTI_SECRET_KEY: z.string().optional(),
});

export const env = envSchema.parse(process.env);