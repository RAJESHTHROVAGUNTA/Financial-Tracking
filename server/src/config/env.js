import { fileURLToPath } from 'node:url';
import { z } from 'zod';

// Node loads the file natively. It is optional because hosts and CI inject variables directly.
try {
  process.loadEnvFile(fileURLToPath(new URL('../../.env', import.meta.url)));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/fintrack'),
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
  throw new Error(`Invalid environment configuration (see server/.env.example):\n${details}`);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';
