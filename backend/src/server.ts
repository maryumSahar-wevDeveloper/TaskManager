import mongoose from "mongoose";
import { app } from "./app";
import { env } from "./config/env";
import { logger } from "./config/logger";

async function start() {
  mongoose.connection.on("disconnected", () => logger.warn({ event: "database_disconnected" }, "Database disconnected"));
  mongoose.connection.on("error", (error) => logger.error({ err: error }, "Database connection error"));
  await mongoose.connect(env.MONGODB_URI);
  logger.info({ event: "database_connected" }, "Database connected");
  const server = app.listen(env.PORT, () => logger.info({ port: env.PORT, version: env.APP_VERSION }, "Application started"));
  const shutdown = (signal: string) => {
    logger.info({ signal }, "Graceful shutdown started");
    server.close(() => {
      mongoose.disconnect().then(() => process.exit(0)).catch((error) => {
        logger.error({ err: error }, "Database disconnect failed");
        process.exit(1);
      });
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

start().catch((error) => {
  logger.fatal({ err: error }, "Application startup failed");
  process.exit(1);
});
