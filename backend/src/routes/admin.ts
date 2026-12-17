import { Router } from "express";
import { authenticate, requireAdmin } from "../middleware/auth";
import { Task } from "../models/Task";
import { User } from "../models/User";

const router = Router();
router.use(authenticate, requireAdmin);

router.get("/users", async (_req, res, next) => {
  try {
    const users = await User.find().select("name email role createdAt").sort({ createdAt: -1 });
    res.json({ users: users.map((user) => ({ id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt })) });
  } catch (error) { next(error); }
});

router.get("/tasks", async (_req, res, next) => {
  try {
    const tasks = await Task.find().sort({ createdAt: -1 }).populate("createdBy", "name email");
    res.json({ tasks });
  } catch (error) { next(error); }
});

export default router;
