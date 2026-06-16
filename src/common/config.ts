import * as dotenv from "dotenv";
import { z } from "zod";

// Load .env into process.env (no-op if the file is absent). This is the ONLY
// place the process is allowed to read raw environment variables.
dotenv.config();

/**
 * An optional secret: treats an empty string the same as "not set", so a blank
 * `FOO=` line in .env is accepted as undefined rather than failing min-length.
 */
const optionalSecret = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().min(1).optional(),
);

/**
 * Zod schema for every environment variable the service consumes.
 *
 * Fail-fast contract: required vars have NO default and NO empty-string
 * fallback — a missing/invalid value throws at boot with the aggregated issues.
 * Vars with sensible non-secret defaults (NODE_ENV, PORT, ...) may default.
 */
const configSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().max(65535).default(3000),
  SERVICE_NAME: z.string().min(1).default("agx-backend"),
  LOG_LEVEL: z
    .enum(["error", "warn", "info", "http", "verbose", "debug", "silly"])
    .default("info"),

  // Observability — optional in dev; when present, logs ship to Datadog.
  DATADOG_API_KEY: optionalSecret,

  // Postgres — all required (the service is backed by a database).
  POSTGRES_HOST: z.string().min(1),
  POSTGRES_PORT: z.coerce.number().int().positive().max(65535).default(5432),
  POSTGRES_USER: z.string().min(1),
  POSTGRES_PASSWORD: z.string().min(1),
  POSTGRES_DB: z.string().min(1),

  // Auth — required. JWKS_URI / JWT_ISSUER drive Bearer verification;
  // ORCHESTRATOR_SECURITY_TOKEN is the service-to-service shared secret.
  JWKS_URI: z.string().url(),
  JWT_ISSUER: z.string().min(1),
  ORCHESTRATOR_SECURITY_TOKEN: z.string().min(1),

  // AI provider key — optional placeholder; wired when the AI seam lands.
  AI_PROVIDER_API_KEY: optionalSecret,
});

/** The typed, validated configuration object passed throughout the app. */
export type IConfig = z.infer<typeof configSchema>;

/**
 * Parse + validate environment configuration exactly once.
 *
 * Throws an Error with all aggregated zod issues if anything is missing or
 * invalid. Accepts an explicit source so tests can inject without globals.
 */
export function loadConfig(source: NodeJS.ProcessEnv = process.env): IConfig {
  const parsed = configSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return parsed.data;
}
