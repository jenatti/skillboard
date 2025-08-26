import 'dotenv/config';
import { z } from "zod";

const schema = z.object({
  AUTH_PROVIDER: z.enum(["jwt","cognito"]).default("jwt"),
  EMAIL_PROVIDER: z.enum(["smtp","ses"]).default("smtp"),
  STORAGE_PROVIDER: z.enum(["minio","s3"]).default("minio"),
  QUEUE_PROVIDER: z.enum(["redis","sqs"]).default("redis"),

  DATABASE_URL: z.string(),
  REDIS_URL: z.string().default("redis://localhost:6379"),

  ALLOW_SELF_SERVE_ORG: z.string().default('true'),
  SEED_SUPERUSER_EMAIL: z.string().optional(),
  SEED_SUPERUSER_PASSWORD: z.string().optional(),

  SMTP_HOST: z.string().default("localhost"),
  SMTP_PORT: z.coerce.number().default(1026),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),

  SES_REGION: z.string().optional(),
  SES_SENDER: z.string().optional(),

  MINIO_ENDPOINT: z.string().default("localhost"),
  MINIO_PORT: z.coerce.number().default(9000),
  MINIO_ACCESS_KEY: z.string().default("minioadmin"),
  MINIO_SECRET_KEY: z.string().default("minioadmin"),
  MINIO_BUCKET: z.string().default("uploads"),
  S3_BUCKET: z.string().optional(),
  AWS_REGION: z.string().default("us-east-1"),

  JWT_ACCESS_SECRET: z.string().default("dev_access_secret_change_me"),
  JWT_REFRESH_SECRET: z.string().default("dev_refresh_secret_change_me"),
  JWT_ACCESS_TTL_SEC: z.coerce.number().default(900),
  JWT_REFRESH_TTL_SEC: z.coerce.number().default(2592000),

  APP_ORIGIN: z.string().default("http://localhost:3000"),
  RESET_TOKEN_SECRET: z.string().default("dev_reset_secret"),
  VERIFY_TOKEN_SECRET: z.string().default("dev_verify_secret"),
  RESET_TOKEN_TTL_SEC: z.coerce.number().default(900),
  VERIFY_TOKEN_TTL_SEC: z.coerce.number().default(86400),
  INVITE_TOKEN_SECRET: z.string().default("dev_invite_secret"),
  INVITE_TOKEN_TTL_SEC: z.coerce.number().default(604800),
  REQUIRE_EMAIL_VERIFICATION: z
    .enum(["true", "false"]).default("false")
    .transform((v) => v === "true"),

  COGNITO_USER_POOL_ID: z.string().optional(),
  COGNITO_CLIENT_ID: z.string().optional(),
  COGNITO_REGION: z.string().optional()
});

export const env = schema.parse(process.env);

// Helper functions
export const isSelfServeOrgAllowed = env.ALLOW_SELF_SERVE_ORG === 'true';
export const isSuperuser = (u?: { platformRole?: string | null }) => u?.platformRole === 'SUPERUSER';