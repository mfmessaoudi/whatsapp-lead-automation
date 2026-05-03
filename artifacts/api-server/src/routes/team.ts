import { Router } from "express";
import { db, workspaceMembersTable, workspacesTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";
import { InviteTeamMemberBody } from "@workspace/api-zod";

const router = Router();

async function checkOwnerOrAdmin(workspaceId: string, userId: string) {
  const [ws] = await db.select().from(workspacesTable).where(eq(workspacesTable.id, workspaceId)).limit(1);
  if (!ws) return null;
  if (ws.owner_id === userId) return ws;
  const [m] = await db.select().from(workspaceMembersTable)
    .where(and(eq(workspaceMembersTable.workspace_id, workspaceId), eq(workspaceMembersTable.user_id, userId))).limit(1);
  if (m && (m.role === "owner" || m.role === "admin")) return ws;
  return null;
}

router.get("/workspaces/:workspaceId/team", requireAuth, async (req: AuthRequest, res) => {
  try {
    const [ws] = await db.select().from(workspacesTable).where(eq(workspacesTable.id, req.params.workspaceId!)).limit(1);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }
    const members = await db.select().from(workspaceMembersTable)
      .where(eq(workspaceMembersTable.workspace_id, req.params.workspaceId!));
    res.json(members);
  } catch (err) { req.log.error({ err }); res.status(500).json({ error: "Internal error" }); }
});

router.post("/workspaces/:workspaceId/team", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkOwnerOrAdmin(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(403).json({ error: "Forbidden" }); return; }
    const body = InviteTeamMemberBody.parse(req.body);
    const [existingUser] = await db.select().from(usersTable).where(eq(usersTable.email, body.email)).limit(1);
    const [member] = await db.insert(workspaceMembersTable).values({
      workspace_id: req.params.workspaceId!,
      user_id: existingUser?.id ?? null,
      email: body.email,
      full_name: existingUser?.full_name ?? null,
      role: body.role,
    }).returning();
    res.status(201).json(member);
  } catch (err) { req.log.error({ err }); res.status(400).json({ error: "Invalid request" }); }
});

router.delete("/workspaces/:workspaceId/team/:memberId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkOwnerOrAdmin(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(403).json({ error: "Forbidden" }); return; }
    await db.delete(workspaceMembersTable)
      .where(and(eq(workspaceMembersTable.id, req.params.memberId!), eq(workspaceMembersTable.workspace_id, req.params.workspaceId!)));
    res.json({ success: true });
  } catch (err) { req.log.error({ err }); res.status(500).json({ error: "Internal error" }); }
});

export default router;
