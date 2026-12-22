import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const jwtLifetime = z.string().default("15m").transform((value, ctx) => {
  const match = /^([1-9]\d*)(s|m|h)$/.exec(value);
  if (!match) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "JWT_EXPIRES_IN must be between 60 seconds and 1 hour (for example, 15m)" });
    return z.NEVER;
  }
  const amount = Number(match[1]);
  const seconds = amount * (match[2] === "h" ? 3600 : match[2] === "m" ? 60 : 1);
  if (!Number.isSafeInteger(seconds) || seconds < 60 || seconds > 3600) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "JWT_EXPIRES_IN must be between 60 seconds and 1 hour" });
    return z.NEVER;
  }
  return seconds;
});

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  JWT_EXPIRES_IN: jwtLifetime,
  CORS_ORIGIN: z.string().url().default("http://localhost:5173"),
  STORAGE_PROVIDER: z.enum(["local", "s3"]).default("local"),
  UPLOAD_DIR: z.string().default("uploads"),
  AWS_REGION: z.string().optional(),
  AWS_S3_BUCKET: z.string().optional(),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  APP_VERSION: z.string().default("1.0.0")
}).superRefine((env, ctx) => {
  if (env.STORAGE_PROVIDER === "s3" && (!env.AWS_REGION || !env.AWS_S3_BUCKET)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["AWS_S3_BUCKET"], message: "AWS_REGION and AWS_S3_BUCKET are required when STORAGE_PROVIDER=s3" });
  }
});

export const env = schema.parse(process.env);
