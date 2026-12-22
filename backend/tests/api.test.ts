import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import jwt from "jsonwebtoken";
import { app } from "../src/app";
import { AuthSession } from "../src/models/AuthSession";
import { User } from "../src/models/User";
import { Task } from "../src/models/Task";

let mongo: MongoMemoryServer | undefined;

async function register(email: string, name = "Test User") {
  const response = await request(app).post("/api/auth/register").send({ name, email, password: "correct-horse-battery" });
  return response.body.token as string;
}

describe("REST API", () => {
  beforeAll(async () => {
    if (process.env.TEST_MONGODB_URI) await mongoose.connect(process.env.TEST_MONGODB_URI);
    else {
      mongo = await MongoMemoryServer.create({ binary: { version: "7.0.24" } });
      await mongoose.connect(mongo.getUri());
    }
  });
  afterEach(async () => {
    if (mongoose.connection.readyState === 1) await Promise.all([AuthSession.deleteMany({}), User.deleteMany({}), Task.deleteMany({})]);
  });
  afterAll(async () => { await mongoose.disconnect(); if (mongo) await mongo.stop(); });

  it("registers and logs in a user without allowing a public admin role", async () => {
    const response = await request(app).post("/api/auth/register").send({
      name: "Example User", email: "EXAMPLE@example.com", password: "correct-horse-battery", role: "admin"
    });
    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe("user");
    expect(response.body.user).not.toHaveProperty("password");
    const login = await request(app).post("/api/auth/login").send({ email: "example@example.com", password: "correct-horse-battery" });
    expect(login.status).toBe(200);
    expect(login.body.token).toBeTruthy();
    const claims = jwt.decode(login.body.token);
    expect(claims).toMatchObject({ iss: "task-manager-api", aud: "task-manager-client" });
    if (!claims || typeof claims === "string" || typeof claims.exp !== "number" || typeof claims.iat !== "number") {
      throw new Error("Login token must include issued-at and expiration claims");
    }
    expect(claims.exp - claims.iat).toBeGreaterThan(0);
    expect(claims.exp - claims.iat).toBeLessThanOrEqual(3600);
  });

  it("rejects invalid credentials and unauthenticated task access", async () => {
    await register("auth@example.com");
    expect((await request(app).post("/api/auth/login").send({ email: "auth@example.com", password: "wrong-password" })).status).toBe(401);
    expect((await request(app).get("/api/tasks")).status).toBe(401);
    const token = await register("filters@example.com");
    expect((await request(app).get("/api/tasks?status=unknown").set("Authorization", `Bearer ${token}`)).status).toBe(400);
  });

  it("revokes only the logged-out token and rejects expired server-side sessions", async () => {
    const token = await register("logout@example.com");
    const secondToken = (await request(app).post("/api/auth/login").send({
      email: "logout@example.com", password: "correct-horse-battery"
    })).body.token as string;

    expect((await request(app).post("/api/auth/logout").set("Authorization", `Bearer ${token}`)).status).toBe(204);
    expect((await request(app).get("/api/tasks").set("Authorization", `Bearer ${token}`)).status).toBe(401);
    expect((await request(app).get("/api/tasks").set("Authorization", `Bearer ${secondToken}`)).status).toBe(200);

    await AuthSession.updateOne({
      user: (await User.findOne({ email: "logout@example.com" }))!._id,
      revokedAt: null
    }, { expiresAt: new Date(Date.now() - 1000) });
    expect((await request(app).get("/api/tasks").set("Authorization", `Bearer ${secondToken}`)).status).toBe(401);
  });

  it("uses the current account role and rejects sessions for deleted accounts", async () => {
    const admin = await User.create({ name: "Administrator", email: "role-check@example.com", password: "correct-horse-battery", role: "admin" });
    const token = (await request(app).post("/api/auth/login").send({
      email: admin.email, password: "correct-horse-battery"
    })).body.token as string;

    await User.updateOne({ _id: admin._id }, { role: "user" });
    expect((await request(app).get("/api/admin/users").set("Authorization", `Bearer ${token}`)).status).toBe(403);
    await User.deleteOne({ _id: admin._id });
    expect((await request(app).get("/api/admin/users").set("Authorization", `Bearer ${token}`)).status).toBe(401);
  });

  it("supports task CRUD and prevents another user from accessing the task", async () => {
    const owner = await register("owner@example.com");
    const stranger = await register("stranger@example.com");
    const created = await request(app).post("/api/tasks").set("Authorization", `Bearer ${owner}`).send({ title: "Ship release", status: "Pending", priority: "High" });
    expect(created.status).toBe(201);
    const id = created.body.task._id;
    expect((await request(app).get(`/api/tasks/${id}`).set("Authorization", `Bearer ${stranger}`)).status).toBe(404);
    expect((await request(app).patch(`/api/tasks/${id}`).set("Authorization", `Bearer ${stranger}`).send({ title: "Hijacked" })).status).toBe(404);
    expect((await request(app).delete(`/api/tasks/${id}`).set("Authorization", `Bearer ${stranger}`)).status).toBe(404);
    const updated = await request(app).patch(`/api/tasks/${id}`).set("Authorization", `Bearer ${owner}`).send({ status: "Completed", title: "Ship release" });
    expect(updated.body.task.status).toBe("Completed");
    expect((await request(app).delete(`/api/tasks/${id}`).set("Authorization", `Bearer ${owner}`)).status).toBe(204);
  });

  it("restricts admin endpoints and permits an administrator to view all users and tasks", async () => {
    const userToken = await register("regular@example.com");
    expect((await request(app).get("/api/admin/users").set("Authorization", `Bearer ${userToken}`)).status).toBe(403);
    const admin = await User.create({ name: "Administrator", email: "admin@example.com", password: "correct-horse-battery", role: "admin" });
    const adminToken = (await request(app).post("/api/auth/login").send({ email: admin.email, password: "correct-horse-battery" })).body.token;
    await request(app).post("/api/tasks").set("Authorization", `Bearer ${userToken}`).send({ title: "User task" });
    const tasks = await request(app).get("/api/admin/tasks").set("Authorization", `Bearer ${adminToken}`);
    expect(tasks.status).toBe(200);
    expect(tasks.body.tasks).toHaveLength(1);
    expect((await request(app).get("/api/admin/users").set("Authorization", `Bearer ${adminToken}`)).body.users).toHaveLength(2);
    expect((await request(app).delete(`/api/tasks/${tasks.body.tasks[0]._id}`).set("Authorization", `Bearer ${adminToken}`)).status).toBe(204);
  });

  it("validates attachment types and accepts supported files up to five megabytes", async () => {
    const token = await register("files@example.com");
    const task = await request(app).post("/api/tasks").set("Authorization", `Bearer ${token}`).send({ title: "Add report" });
    const id = task.body.task._id;
    expect((await request(app).post(`/api/tasks/${id}/attachment`).set("Authorization", `Bearer ${token}`).attach("file", Buffer.from("<script>alert(1)</script>"), { filename: "bad.html", contentType: "text/html" })).status).toBe(400);
    expect((await request(app).post(`/api/tasks/${id}/attachment`).set("Authorization", `Bearer ${token}`).attach("file", Buffer.from("not a png"), { filename: "fake.png", contentType: "image/png" })).status).toBe(400);
    expect((await request(app).post(`/api/tasks/${id}/attachment`).set("Authorization", `Bearer ${token}`).attach("file", Buffer.alloc(5 * 1024 * 1024 + 1), { filename: "large.txt", contentType: "text/plain" })).status).toBe(400);
    const upload = await request(app).post(`/api/tasks/${id}/attachment`).set("Authorization", `Bearer ${token}`).attach("file", Buffer.from("safe report"), { filename: "report.txt", contentType: "text/plain" });
    expect(upload.status).toBe(201);
    expect((await request(app).get(`/api/tasks/${id}/attachment`).set("Authorization", `Bearer ${token}`)).text).toBe("safe report");
    expect((await request(app).delete(`/api/tasks/${id}/attachment`).set("Authorization", `Bearer ${token}`)).status).toBe(204);
  });

  it("reports application health and database readiness", async () => {
    expect((await request(app).get("/api/health")).body).toMatchObject({ status: "ok", version: "test" });
    expect((await request(app).get("/api/ready")).status).toBe(200);
    await mongoose.disconnect();
    expect((await request(app).get("/api/ready")).status).toBe(503);
  });
});
