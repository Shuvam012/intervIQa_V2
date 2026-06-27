import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().default(5001),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters long for production security'),
  JWT_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters long'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  DATABASE_URL: z.string().url('DATABASE_URL must be a valid connection string'),
});

const parseEnv = () => {
  // If in development and vars are missing, we can provide defaults for easy setup
  const isDev = process.env.NODE_ENV !== 'production';
  const defaults = {
    JWT_SECRET: process.env.JWT_SECRET || 'dev_secret_key_which_is_over_thirty_two_chars_long',
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_key_which_is_over_thirty_two_chars_long',
    DATABASE_URL: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/interviqa_auth',
  };

  const env = {
    ...process.env,
    JWT_SECRET: process.env.JWT_SECRET || defaults.JWT_SECRET,
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || defaults.JWT_REFRESH_SECRET,
    DATABASE_URL: process.env.DATABASE_URL || defaults.DATABASE_URL,
  };

  const parsed = envSchema.safeParse(env);

  if (!parsed.success) {
    console.error('❌ Invalid environment configuration:');
    console.error(JSON.stringify(parsed.error.format(), null, 2));
    process.exit(1);
  }

  return parsed.data;
};

export const config = parseEnv();
