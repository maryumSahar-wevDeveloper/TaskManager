import { Router } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { env } from "../config/env";
import { User } from "../models/User";
import { authenticate } from "../middleware/auth";

const router = Router();
const credentials = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(128)
});
const loginInput = credentials.pick({ email: true, password: true });

function tokenFor(user: { _id: unknown; role: string }) {
  return jwt.sign({ role: user.role }, env.JWT_SECRET, { subject: String(user._id), expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"] });
}

router.post("/register", async (req, res, next) => {
  try {
    const input = credentials.parse(req.body);
    const email = input.email.toLowerCase();
    if (await User.exists({ email })) return res.status(409).json({ message: "An account with that email already exists" });
    const user = await User.create({ ...input, email, role: "user" });
    res.status(201).json({ token: tokenFor(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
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
    res.json({ token: tokenFor(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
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
