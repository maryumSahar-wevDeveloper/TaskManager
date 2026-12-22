import { Router } from "express";
import { Types } from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { env } from "../config/env";
import { AuthSession } from "../models/AuthSession";
import { User } from "../models/User";
import { authenticate } from "../middleware/auth";

const router = Router();
const credentials = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128)
});
const loginInput = credentials.pick({ email: true, password: true });

async function tokenFor(user: { _id: Types.ObjectId }) {
  const expiresAt = new Date(Date.now() + env.JWT_EXPIRES_IN * 1000);
  const session = await AuthSession.create({ user: user._id, expiresAt });
  return jwt.sign({}, env.JWT_SECRET, {
    subject: String(user._id),
    jwtid: String(session._id),
    expiresIn: env.JWT_EXPIRES_IN,
    issuer: "task-manager-api",
    audience: "task-manager-client",
    algorithm: "HS256"
  });
}

router.post("/register", async (req, res, next) => {
  try {
    const input = credentials.parse(req.body);
    const email = input.email.toLowerCase();
    if (await User.exists({ email })) return res.status(409).json({ message: "An account with that email already exists" });
    const user = await User.create({ ...input, email, role: "user" });
    res.status(201).json({ token: await tokenFor(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) return res.status(409).json({ message: "An account with that email already exists" });
    next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const input = loginInput.parse(req.body);
    const user = await User.findOne({ email: input.email.toLowerCase() }).select("+password");
    if (!user || !(await bcrypt.compare(input.password, user.password))) {
      req.log?.warn("Authentication failed");
      return res.status(401).json({ message: "Invalid email or password" });
    }
    res.json({ token: await tokenFor(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    next(error);
  }
});

router.post("/logout", authenticate, async (req, res, next) => {
  try {
    await AuthSession.findByIdAndUpdate(req.authSessionId, { revokedAt: new Date() });
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

router.get("/me", authenticate, async (req, res, next) => {
  try {
    const user = await User.findById(req.user!.id).select("name email role");
    if (!user) return res.status(401).json({ message: "User no longer exists" });
    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) { next(error); }
});

export default router;
