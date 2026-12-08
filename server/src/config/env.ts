import 'dotenv/config';
import { z } from 'zod';

const optionalNonEmptyString = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
  z.string().trim().min(1).optional(),
);

const booleanString = z
  .enum(['true', 'false'])
  .optional()
  .default('false')
  .transform((val) => val === 'true');

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(8080),
    API_PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    TRUST_PROXY: booleanString,
    RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).default(60_000),
    RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(10_000).default(100),
    AI_RATE_LIMIT_MAX: z.coerce.number().int().min(1).max(1000).default(60),
    GEMINI_API_KEY: optionalNonEmptyString,
    GEMINI_API_KEY_1: optionalNonEmptyString,
    GEMINI_API_KEY_2: optionalNonEmptyString,
    GEMINI_API_KEY_3: optionalNonEmptyString,
    GEMINI_API_KEY_4: optionalNonEmptyString,
    GEMINI_MODEL: z.string().trim().min(1).default('gemini-4-hydrogen'),
    GEMINI_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120_000).default(45_000),
    GEMINI_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(2),
    GEMINI_MAX_TOOL_ROUNDS: z.coerce.number().int().min(1).max(10).default(4),
    GEMINI_MAX_TOOL_CALLS: z.coerce.number().int().min(1).max(20).default(6),
    GEMINI_TOOL_TIMEOUT_MS: z.coerce.number().int().min(10).max(30_000).default(15_000),
    GEMINI_ASSISTANT_BUDGET_MS: z.coerce.number().int().min(2000).max(120_000).default(40_000),
    GOOGLE_GENAI_USE_VERTEXAI: booleanString,
    GOOGLE_CLOUD_PROJECT: optionalNonEmptyString,
    GOOGLE_CLOUD_LOCATION: z.string().trim().min(1).default('global'),
    GROQ_API_KEY: optionalNonEmptyString,
    GROQ_MODEL: z.string().trim().min(1).default('openai/gpt-oss-120b'),
    CLOUDFLARE_ACCOUNT_ID: optionalNonEmptyString,
    CLOUDFLARE_API_TOKEN: optionalNonEmptyString,
    CLOUDFLARE_MODEL: z.string().trim().min(1).default('@cf/meta/llama-3.3-70b-instruct-fp8-fast'),
    OPENROUTER_API_KEY: optionalNonEmptyString,
    OPENROUTER_MODEL: z
      .string()
      .trim()
      .min(1)
      .default('nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free'),
    AI_FALLBACK_ENABLED: z
      .enum(['true', 'false'])
      .optional()
      .default('true')
      .transform((val) => val === 'true'),
    AI_PROVIDER_PRIORITY: optionalNonEmptyString,
    AI_PROVIDER_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120_000).default(20_000),
    AI_MAX_RETRIES_PER_PROVIDER: z.coerce.number().int().min(0).max(5).default(2),
    AI_CIRCUIT_FAILURE_THRESHOLD: z.coerce.number().int().min(1).max(20).default(3),
    AI_CIRCUIT_COOLDOWN_MS: z.coerce.number().int().min(100).max(600_000).default(45_000),
    AI_MAX_TOOL_CALLS: z.coerce.number().int().min(1).max(20).optional(),
    ADMIN_API_TOKEN: optionalNonEmptyString,
  })
  .superRefine((val, ctx) => {
    if (val.GOOGLE_GENAI_USE_VERTEXAI && !val.GOOGLE_CLOUD_PROJECT) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['GOOGLE_CLOUD_PROJECT'],
        message: 'GOOGLE_CLOUD_PROJECT is required when GOOGLE_GENAI_USE_VERTEXAI=true.',
      });
    }
  });

export type AppEnv = z.infer<typeof envSchema>;

export function parseEnv(rawEnv: Record<string, string | undefined>): AppEnv {
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }
  return parsed.data;
}

export const env = parseEnv(process.env);
