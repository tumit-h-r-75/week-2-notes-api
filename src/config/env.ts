import { z } from 'zod';

/**
 * Every setting the app reads from the environment, checked once at startup.
 * A missing or wrong value stops the app with a clear message, instead of
 * failing later on the first request that needs it.
 */
export const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3200),
  /** clients send it in the x-api-key header to create, change or delete */
  API_KEY: z.string({ error: 'API_KEY is required' }).min(16, 'API_KEY must be at least 16 characters'),
  /** lowest level that is printed: debug < log < warn < error */
  LOG_LEVEL: z.enum(['debug', 'log', 'warn', 'error']).default('log'),
  /** json: one JSON object per line (for log tools); pretty: coloured text for reading locally */
  LOG_FORMAT: z.enum(['json', 'pretty']).default('json'),
});

export type Env = z.infer<typeof EnvSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = EnvSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}
