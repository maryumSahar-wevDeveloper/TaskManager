import mongoose from "mongoose";
import { env } from "../config/env";
import { AuthSession } from "../models/AuthSession";
import { User } from "../models/User";

async function initAdmin() {
  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!name || !email || !password || password.length < 12) {
    throw new Error("Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) before running admin:init");
  }
  await mongoose.connect(env.MONGODB_URI);
  const existing = await User.findOne({ email });
  if (existing) {
    await AuthSession.updateMany({ user: existing._id, revokedAt: null }, { revokedAt: new Date() });
    existing.role = "admin";
    existing.name = name;
    existing.password = password;
    await existing.save();
  } else {
    await User.create({ name, email, password, role: "admin" });
  }
  console.log(`Administrator initialized: ${email}`);
  await mongoose.disconnect();
}

initAdmin().catch(async (error) => {
  console.error(error.message);
  await mongoose.disconnect();
  process.exit(1);
});
