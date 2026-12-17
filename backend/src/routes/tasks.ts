import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { authenticate } from "../middleware/auth";
import { upload } from "../middleware/upload";
import { Task } from "../models/Task";
import { downloadUrl, readLocalFile, removeFile, saveFile } from "../services/storage";
import { env } from "../config/env";

const router = Router();
const taskInput = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000).optional(),
  status: z.enum(["Pending", "In Progress", "Completed"]).optional(),
  priority: z.enum(["Low", "Medium", "High"]).optional(),
  dueDate: z.union([z.string().datetime(), z.literal("")]).optional()
});
const patchInput = taskInput.partial();
const listQuery = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(["Pending", "In Progress", "Completed"]).optional(),
  priority: z.enum(["Low", "Medium", "High"]).optional()
});

function validFileContent(file: Express.Multer.File) {
  const extension = file.originalname.split(".").pop()?.toLowerCase();
  if (extension === "pdf") return file.buffer.subarray(0, 5).toString() === "%PDF-";
  if (extension === "png") return file.buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (extension === "jpg" || extension === "jpeg") return file.buffer[0] === 0xff && file.buffer[1] === 0xd8 && file.buffer[2] === 0xff;
  return extension === "txt" && !file.buffer.includes(0);
}

function scope(req: Express.Request) {
  return req.user!.role === "admin" ? {} : { createdBy: req.user!.id };
}
function validId(id: string) { return mongoose.isValidObjectId(id); }

router.use(authenticate);

router.get("/", async (req, res, next) => {
  try {
    const query = listQuery.parse(req.query);
    const filter: Record<string, unknown> = { ...scope(req) };
    if (query.status) filter.status = query.status;
    if (query.priority) filter.priority = query.priority;
    if (query.search) filter.title = { $regex: query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    const tasks = await Task.find(filter).sort({ createdAt: -1 }).populate("createdBy", "name email");
    res.json({ tasks });
  } catch (error) { next(error); }
});

router.post("/", async (req, res, next) => {
  try {
    const input = taskInput.parse(req.body);
    const task = await Task.create({ ...input, dueDate: input.dueDate || undefined, createdBy: req.user!.id });
    res.status(201).json({ task });
  } catch (error) { next(error); }
});

router.get("/:id", async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(404).json({ message: "Task not found" });
    const task = await Task.findOne({ _id: req.params.id, ...scope(req) }).populate("createdBy", "name email");
    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json({ task });
  } catch (error) { next(error); }
});

router.patch("/:id", async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(404).json({ message: "Task not found" });
    const input = patchInput.parse(req.body);
    const updates = { ...input, ...(input.dueDate !== undefined ? { dueDate: input.dueDate || null } : {}) };
    const task = await Task.findOneAndUpdate({ _id: req.params.id, ...scope(req) }, updates, { returnDocument: "after", runValidators: true });
    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json({ task });
  } catch (error) { next(error); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(404).json({ message: "Task not found" });
    const task = await Task.findOneAndDelete({ _id: req.params.id, ...scope(req) });
    if (!task) return res.status(404).json({ message: "Task not found" });
    if (task.attachment) await removeFile(task.attachment.key);
    res.status(204).end();
  } catch (error) { next(error); }
});

router.post("/:id/attachment", (req, res, next) => {
  upload.single("file")(req, res, (error) => {
    if (error) return next(error);
    next();
  });
}, async (req, res, next) => {
  let newAttachment: Awaited<ReturnType<typeof saveFile>> | undefined;
  try {
    if (!validId(req.params.id)) return res.status(404).json({ message: "Task not found" });
    if (!req.file) return res.status(400).json({ message: "A file is required" });
    if (!validFileContent(req.file)) {
      req.log?.warn({ mimeType: req.file.mimetype }, "Uploaded file content type mismatch");
      return res.status(400).json({ message: "File content does not match its type" });
    }
    const task = await Task.findOne({ _id: req.params.id, ...scope(req) });
    if (!task) return res.status(404).json({ message: "Task not found" });
    newAttachment = await saveFile(req.file);
    const oldKey = task.attachment?.key;
    task.attachment = newAttachment;
    await task.save();
    if (oldKey) await removeFile(oldKey);
    res.status(201).json({ task });
  } catch (error) {
    if (newAttachment) await removeFile(newAttachment.key).catch((cleanupError) => req.log?.error({ err: cleanupError }, "Attachment cleanup failed"));
    next(error);
  }
});

router.get("/:id/attachment", async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(404).json({ message: "Task not found" });
    const task = await Task.findOne({ _id: req.params.id, ...scope(req) });
    if (!task?.attachment) return res.status(404).json({ message: "Attachment not found" });
    if (env.STORAGE_PROVIDER === "s3") return res.redirect(302, await downloadUrl(task.attachment.key, task.attachment.originalName));
    const data = await readLocalFile(task.attachment.key);
    res.type(task.attachment.mimeType).set("Content-Disposition", `attachment; filename="${encodeURIComponent(task.attachment.originalName)}"`).send(data);
  } catch (error) { next(error); }
});

router.delete("/:id/attachment", async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(404).json({ message: "Task not found" });
    const task = await Task.findOne({ _id: req.params.id, ...scope(req) });
    if (!task?.attachment) return res.status(404).json({ message: "Attachment not found" });
    const key = task.attachment.key;
    task.attachment = undefined;
    await task.save();
    await removeFile(key);
    res.status(204).end();
  } catch (error) { next(error); }
});

export default router;
