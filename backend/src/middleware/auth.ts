import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import jwt, { JwtPayload } from "jsonwebtoken";
import { env } from "../config/env";
import { AuthSession } from "../models/AuthSession";

export async function authenticate(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Authentication required" });
  let payload: JwtPayload;
  try {
    const verified = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: "task-manager-api",
      audience: "task-manager-client"
    });
    if (typeof verified === "string") return res.status(401).json({ message: "Invalid or expired token" });
    payload = verified;
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  if (typeof payload.sub !== "string" || typeof payload.jti !== "string" ||
      !mongoose.isValidObjectId(payload.sub) || !mongoose.isValidObjectId(payload.jti)) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  try {
    const session = await AuthSession.findOne({
      _id: payload.jti,
      user: payload.sub,
      revokedAt: null,
      expiresAt: { $gt: new Date() }
    }).populate<{ user: { role: "admin" | "user" } | null }>("user", "role");
    if (!session?.user) return res.status(401).json({ message: "Invalid or expired token" });
    req.user = { id: payload.sub, role: session.user.role };
    req.authSessionId = payload.jti;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== "admin") return res.status(403).json({ message: "Administrator access required" });
  next();
}
