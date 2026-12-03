import 'dotenv/config';
import { z } from 'zod';

/**
 * Enterprise Environment Variable Schema & Validation
 * Enforces fail-fast configuration startup and cryptographic safety standards.
 */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  BACKEND_PORT: z.coerce.number().int().positive().optional(),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required').refine(
    (url) => url.startsWith('postgres://') || url.startsWith('postgresql://'),
    { message: 'DATABASE_URL must be a valid PostgreSQL connection URI (starting with postgresql:// or postgres://)' }
  ),
  MIGRATION_DATABASE_URL: z
    .string()
    .refine(
      (url) => url.startsWith('postgres://') || url.startsWith('postgresql://'),
      { message: 'MIGRATION_DATABASE_URL must be a valid PostgreSQL connection URI (starting with postgresql:// or postgres://)' }
    )
    .optional(),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters for cryptographic signing integrity'),
  ENCRYPTION_SALT: z.string().min(8, 'ENCRYPTION_SALT must be at least 8 characters for PBKDF2/scrypt key derivation'),
  ENABLE_DEMO_AUTH: z.enum(['true', 'false']).optional().default('false'),
  ENABLE_PERMISSIVE_CORS: z.enum(['true', 'false']).optional().default('false'),
  ALLOWED_ORIGINS: z.string().optional(),
  GLOBAL_BODY_LIMIT: z.string().default('2mb'),
  TRUST_PROXY: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().optional(),
  SMTP_SECURE: z.enum(['true', 'false']).optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_FROM_EMAIL: z.string().optional(),
  SMTP_FROM_NAME: z.string().optional(),
  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_PHONE_NUMBER: z.string().optional(),
  WEBHOOK_ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/, 'WEBHOOK_ENCRYPTION_KEY must be a 64-character hex string (256-bit AES key)')
    .optional(),
});

export type ValidatedEnv = z.infer<typeof envSchema>;

export function validateEnv(rawEnv: Record<string, string | undefined> = process.env): ValidatedEnv {
  // Coalesce BACKEND_PORT into PORT if provided
  const candidate = {
    ...rawEnv,
    PORT: rawEnv.BACKEND_PORT || rawEnv.PORT || '5000',
  };

  const parseResult = envSchema.safeParse(candidate);

  if (!parseResult.success) {
    const errorDetails = parseResult.error.issues.map(issue => `  - [${issue.path.join('.')}] ${issue.message}`).join('\n');
    const errorMessage = `[FATAL CONFIG ERROR] Environment variable validation failed:\n${errorDetails}`;
    console.error(errorMessage);

    if ((candidate as any).NODE_ENV === 'production') {
      process.exit(1);
    } else {
      throw new Error(errorMessage);
    }
  }

  const validated = parseResult.data;

  // Strict Production Hardening Checks
  if (validated.NODE_ENV === 'production') {
    if (validated.ENABLE_DEMO_AUTH === 'true') {
      const demoError = '[CRITICAL SECURITY ERROR] ENABLE_DEMO_AUTH is enabled in production mode. Refusing to start server.';
      console.error(demoError);
      process.exit(1);
    }
    if (validated.JWT_SECRET === 'arsp-crm-enterprise-super-secure-jwt-secret-key-2026') {
      const secError = '[CRITICAL SECURITY ERROR] Insecure sample JWT_SECRET detected in production mode. Refusing to start server.';
      console.error(secError);
      process.exit(1);
    }
    if (validated.ENCRYPTION_SALT === 'arsp-crm-encryption-salt-2026') {
      const saltError = '[CRITICAL SECURITY ERROR] Insecure sample ENCRYPTION_SALT detected in production mode. Refusing to start server.';
      console.error(saltError);
      process.exit(1);
    }
    if (!validated.WEBHOOK_ENCRYPTION_KEY) {
      const whError = '[CRITICAL SECURITY ERROR] WEBHOOK_ENCRYPTION_KEY is required in production mode. Refusing to start server.';
      console.error(whError);
      process.exit(1);
    }
  }

  return validated;
}

// Singleton validated configuration object (fails fast if mandatory configuration is missing)
export const env: ValidatedEnv = validateEnv();
