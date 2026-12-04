import "dotenv/config";
import { z } from "zod";

/** Empty strings in .env are treated as "not set". */
const optional = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() ? v.trim() : undefined));

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(4000),
  /** Public base URL of this API (used to build absolute URLs for locally stored files). */
  PUBLIC_API_URL: z.string().default("http://localhost:4000"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_ACCESS_SECRET: z.string().min(10, "JWT_ACCESS_SECRET is required"),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_SECRET: z.string().min(10, "JWT_REFRESH_SECRET is required"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("30d"),
  REFRESH_TOKEN_COOKIE_NAME: z.string().default("masar_refresh_token"),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),

  // ---- Cloudflare (shared) ----
  CLOUDFLARE_ACCOUNT_ID: optional,

  // ---- Cloudflare R2 (images, PDFs, notes, every non-video file) ----
  CLOUDFLARE_R2_ACCESS_KEY_ID: optional,
  CLOUDFLARE_R2_SECRET_ACCESS_KEY: optional,
  CLOUDFLARE_R2_BUCKET: optional,
  /** Public URL of the bucket: an r2.dev URL or a custom domain, without trailing slash. */
  CLOUDFLARE_R2_PUBLIC_URL: optional,

  // ---- Cloudflare Stream (lesson videos) ----
  /** API token with "Stream:Edit" permission. */
  CLOUDFLARE_STREAM_API_TOKEN: optional,
  /** e.g. customer-abc123xyz.cloudflarestream.com (Stream → Settings). Optional. */
  CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN: optional,
  /** Max video length accepted for direct uploads, in seconds. */
  CLOUDFLARE_STREAM_MAX_DURATION_SECONDS: z.coerce.number().int().positive().default(14400),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

export const isProduction = env.NODE_ENV === "production";

export const isR2Configured = Boolean(
  env.CLOUDFLARE_ACCOUNT_ID &&
    env.CLOUDFLARE_R2_ACCESS_KEY_ID &&
    env.CLOUDFLARE_R2_SECRET_ACCESS_KEY &&
    env.CLOUDFLARE_R2_BUCKET &&
    env.CLOUDFLARE_R2_PUBLIC_URL
);

export const isStreamConfigured = Boolean(
  env.CLOUDFLARE_ACCOUNT_ID && env.CLOUDFLARE_STREAM_API_TOKEN
);
