import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { hashPassword, comparePassword, signToken, requireAuth, type AuthRequest } from "../lib/auth";
import { SignupBody, LoginBody } from "@workspace/api-zod";

const router = Router();

router.post("/auth/signup", async (req, res) => {
  try {
    const body = SignupBody.parse(req.body);
    const existing = await db.select().from(usersTable).where(eq(usersTable.email, body.email)).limit(1);
    if (existing.length > 0) {
      res.status(409).json({ error: "Email already in use" });
      return;
    }
    const password_hash = await hashPassword(body.password);
    const [user] = await db.insert(usersTable).values({
      email: body.email,
      full_name: body.full_name,
      password_hash,
      role: "user",
    }).returning();
    const token = signToken(user.id, user.role);
    res.status(201).json({
      user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role, created_at: user.created_at?.toISOString() },
      token,
      needs_workspace: true,
    });
  } catch (err) {
    req.log.error({ err }, "Signup error");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.post("/auth/login", async (req, res) => {
  try {
    const body = LoginBody.parse(req.body);
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, body.email)).limit(1);
    if (!user) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const valid = await comparePassword(body.password, user.password_hash);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const token = signToken(user.id, user.role);
    res.json({
      user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role, created_at: user.created_at?.toISOString() },
      token,
      needs_workspace: false,
    });
  } catch (err) {
    req.log.error({ err }, "Login error");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.post("/auth/logout", (_req, res) => {
  res.json({ success: true, message: "Logged out" });
});

router.get("/auth/me", requireAuth, async (req: AuthRequest, res) => {
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id)).limit(1);
    if (!user) { res.status(404).json({ error: "Not found" }); return; }
    res.json({ id: user.id, email: user.email, full_name: user.full_name, role: user.role, created_at: user.created_at?.toISOString() });
  } catch (err) {
    req.log.error({ err }, "Get me error");
    res.status(500).json({ error: "Internal error" });
  }
});

export default router;
