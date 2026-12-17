import pino from "pino";
import { env } from "./env";

export const logger = pino({
  level: env.LOG_LEVEL,
  redact: ["req.headers.authorization", "password", "token", "JWT_SECRET", "MONGODB_URI"]
});
