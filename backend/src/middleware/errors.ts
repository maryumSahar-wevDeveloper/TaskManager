import { ErrorRequestHandler, RequestHandler } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { logger } from "../config/logger";

export const notFound: RequestHandler = (_req, res) => res.status(404).json({ message: "Not found" });

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) return res.status(400).json({ message: "Validation failed", errors: error.flatten().fieldErrors });
  if (error instanceof multer.MulterError || error.message?.startsWith("Unsupported file type")) {
    logger.warn({ err: error }, "File upload rejected");
    return res.status(400).json({ message: error.message });
  }
  const status = Number(error.statusCode || error.status) || 500;
  if (status >= 500) logger.error({ err: error }, "Request failed");
  res.status(status).json({ message: status >= 500 ? "Internal server error" : error.message });
};
