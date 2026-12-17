import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  JWT_EXPIRES_IN: z.string().default("1h"),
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
