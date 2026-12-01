import { z } from 'zod';

const optionalNonEmptyString = z.preprocess(
  (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
  z.string().min(1).optional()
);

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(3000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  ACCESS_TOKEN_TTL_SEC: z.coerce.number().int().default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().default(30),
  CORS_ORIGINS: z.string().default(''),
  TRUSTED_PROXY_HOPS: z.coerce.number().int().min(0).default(1),
  BETTER_AUTH_URL: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
    z.string().url().optional()
  ),
  GOOGLE_APPLICATION_CREDENTIALS: optionalNonEmptyString,
  GOOGLE_SPREADSHEET_ID: optionalNonEmptyString,
  GOOGLE_SHEET_RANGE: z.string().min(1).default('Sheet1!A:K'),
  ARGON_MEMORY_KIB: z.coerce.number().int().default(19456),
  ARGON_TIME_COST: z.coerce.number().int().default(2),
  HASH_CONCURRENCY: z.coerce.number().int().min(1).default(4),
  ENFORCE_XP_RULES: z.preprocess((v) => v === 'true' || v === true, z.boolean()).default(true),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  ENABLE_DOCS: z.preprocess((v) => v === 'true' || v === true, z.boolean()).default(false),
  DOCS_USER: z.string().min(1).default('admin'),
  DOCS_PASSWORD: z.string().min(6).optional(),
});

export type Env = z.infer<typeof schema>;

const INSECURE_PLACEHOLDER_SECRETS = new Set([
  'development_secret_key_sinyallab_must_be_32_bytes_or_more',
  'your_secret_key_sinyallab_must_be_32_bytes_or_more',
  'sinyallab-rahasia-2026',
  'ganti-dengan-password-kuat-2026',
]);

export const loadEnv = (src: Record<string, string | undefined> = process.env): Env => {
  const parsed = schema.parse(src);

  if (parsed.NODE_ENV === 'production' && INSECURE_PLACEHOLDER_SECRETS.has(parsed.JWT_SECRET)) {
    throw new Error('JWT_SECRET di production tidak boleh menggunakan nilai default/placeholder.');
  }

  if (parsed.ENABLE_DOCS) {
    if (
      !parsed.DOCS_PASSWORD ||
      (parsed.NODE_ENV === 'production' &&
        (parsed.DOCS_PASSWORD.length < 12 || INSECURE_PLACEHOLDER_SECRETS.has(parsed.DOCS_PASSWORD)))
    ) {
      throw new Error('DOCS_PASSWORD wajib diisi dengan password unik (min 12 karakter di production) jika ENABLE_DOCS aktif.');
    }
  }

  return parsed;
};
