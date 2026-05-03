import { Router } from "express";
import { db, autoReplyRulesTable, workspacesTable, workspaceMembersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";
import { CreateRuleBody, UpdateRuleBody } from "@workspace/api-zod";

const router = Router();

async function checkAccess(workspaceId: string, userId: string) {
  const [ws] = await db.select().from(workspacesTable).where(eq(workspacesTable.id, workspaceId)).limit(1);
  if (!ws) return null;
  if (ws.owner_id === userId) return ws;
  const [m] = await db.select().from(workspaceMembersTable)
    .where(and(eq(workspaceMembersTable.workspace_id, workspaceId), eq(workspaceMembersTable.user_id, userId))).limit(1);
  return m ? ws : null;
}

router.get("/workspaces/:workspaceId/rules", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkAccess(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }
    const rules = await db.select().from(autoReplyRulesTable)
      .where(eq(autoReplyRulesTable.workspace_id, req.params.workspaceId!));
    res.json(rules);
  } catch (err) { req.log.error({ err }); res.status(500).json({ error: "Internal error" }); }
});

router.post("/workspaces/:workspaceId/rules", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkAccess(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }
    const body = CreateRuleBody.parse(req.body);
    const [rule] = await db.insert(autoReplyRulesTable).values({
      workspace_id: req.params.workspaceId!,
      name: body.name,
      keyword: body.keyword,
      match_type: body.match_type,
      reply_message: body.reply_message,
      priority: body.priority ?? 0,
      is_active: body.is_active ?? true,
    }).returning();
    res.status(201).json(rule);
  } catch (err) { req.log.error({ err }); res.status(400).json({ error: "Invalid request" }); }
});

router.patch("/workspaces/:workspaceId/rules/:ruleId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkAccess(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }
    const body = UpdateRuleBody.parse(req.body);
    const [rule] = await db.update(autoReplyRulesTable)
      .set(body as any)
      .where(and(eq(autoReplyRulesTable.id, req.params.ruleId!), eq(autoReplyRulesTable.workspace_id, req.params.workspaceId!)))
      .returning();
    if (!rule) { res.status(404).json({ error: "Not found" }); return; }
    res.json(rule);
  } catch (err) { req.log.error({ err }); res.status(400).json({ error: "Invalid request" }); }
});

router.delete("/workspaces/:workspaceId/rules/:ruleId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkAccess(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }
    await db.delete(autoReplyRulesTable)
      .where(and(eq(autoReplyRulesTable.id, req.params.ruleId!), eq(autoReplyRulesTable.workspace_id, req.params.workspaceId!)));
    res.json({ success: true });
  } catch (err) { req.log.error({ err }); res.status(500).json({ error: "Internal error" }); }
});

export default router;
