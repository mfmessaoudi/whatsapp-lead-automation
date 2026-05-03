import { Router } from "express";
import { db, workspacesTable, workspaceMembersTable, subscriptionsTable, autoReplyRulesTable, conversationsTable, leadsTable, messagesTable } from "@workspace/db";
import { eq, and, count, sql } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";
import { CreateWorkspaceBody, UpdateWorkspaceBody } from "@workspace/api-zod";
import { PLAN_LIMITS, getBillingMonth, type Plan } from "../lib/plans";

const router = Router();

async function checkWorkspaceAccess(workspaceId: string, userId: string) {
  const [ws] = await db.select().from(workspacesTable).where(eq(workspacesTable.id, workspaceId)).limit(1);
  if (!ws) return null;
  if (ws.owner_id === userId) return ws;
  const [member] = await db.select().from(workspaceMembersTable)
    .where(and(eq(workspaceMembersTable.workspace_id, workspaceId), eq(workspaceMembersTable.user_id, userId)))
    .limit(1);
  if (!member) return null;
  return ws;
}

router.get("/workspaces", requireAuth, async (req: AuthRequest, res) => {
  try {
    const owned = await db.select().from(workspacesTable).where(eq(workspacesTable.owner_id, req.user!.id));
    const memberships = await db.select({ workspace_id: workspaceMembersTable.workspace_id })
      .from(workspaceMembersTable).where(eq(workspaceMembersTable.user_id, req.user!.id));
    const memberIds = memberships.map(m => m.workspace_id);
    const all = [...owned];
    for (const id of memberIds) {
      if (!all.find(w => w.id === id)) {
        const [ws] = await db.select().from(workspacesTable).where(eq(workspacesTable.id, id)).limit(1);
        if (ws) all.push(ws);
      }
    }
    res.json(all);
  } catch (err) { req.log.error({ err }); res.status(500).json({ error: "Internal error" }); }
});

router.post("/workspaces", requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = CreateWorkspaceBody.parse(req.body);
    const [ws] = await db.insert(workspacesTable).values({
      owner_id: req.user!.id,
      name: body.name,
      billing_email: body.billing_email,
      timezone: body.timezone ?? "UTC",
      plan: "free",
      status: "active",
    }).returning();
    await db.insert(subscriptionsTable).values({
      workspace_id: ws.id,
      plan: "free",
      status: "active",
      monthly_message_limit: 50,
      max_rules: 3,
      max_team_members: 1,
    });
    await db.insert(workspaceMembersTable).values({
      workspace_id: ws.id,
      user_id: req.user!.id,
      email: "",
      role: "owner",
    });
    res.status(201).json(ws);
  } catch (err) { req.log.error({ err }); res.status(400).json({ error: "Invalid request" }); }
});

router.get("/workspaces/:workspaceId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkWorkspaceAccess(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }
    res.json(ws);
  } catch (err) { req.log.error({ err }); res.status(500).json({ error: "Internal error" }); }
});

router.patch("/workspaces/:workspaceId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkWorkspaceAccess(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }
    const body = UpdateWorkspaceBody.parse(req.body);
    const [updated] = await db.update(workspacesTable)
      .set({ ...body })
      .where(eq(workspacesTable.id, req.params.workspaceId!))
      .returning();
    res.json(updated);
  } catch (err) { req.log.error({ err }); res.status(400).json({ error: "Invalid request" }); }
});

router.get("/workspaces/:workspaceId/stats", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkWorkspaceAccess(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }

    const billingMonth = getBillingMonth();
    const [sub] = await db.select().from(subscriptionsTable).where(eq(subscriptionsTable.workspace_id, ws.id)).limit(1);
    const plan = (ws.plan ?? "free") as Plan;
    const limits = PLAN_LIMITS[plan];

    const [msgCount] = await db.select({ count: count() }).from(messagesTable)
      .where(and(eq(messagesTable.workspace_id, ws.id), eq(messagesTable.billing_month, billingMonth)));
    const messagesUsed = Number(msgCount?.count ?? 0);

    const [leadCount] = await db.select({ count: count() }).from(leadsTable)
      .where(eq(leadsTable.workspace_id, ws.id));

    const [ruleCount] = await db.select({ count: count() }).from(autoReplyRulesTable)
      .where(and(eq(autoReplyRulesTable.workspace_id, ws.id), eq(autoReplyRulesTable.is_active, true)));

    const [convCount] = await db.select({ count: count() }).from(conversationsTable)
      .where(and(eq(conversationsTable.workspace_id, ws.id), eq(conversationsTable.status, "open")));

    const recentConvs = await db.select().from(conversationsTable)
      .where(eq(conversationsTable.workspace_id, ws.id))
      .orderBy(sql`${conversationsTable.last_message_at} DESC`)
      .limit(5);

    const recentLeads = await db.select().from(leadsTable)
      .where(eq(leadsTable.workspace_id, ws.id))
      .orderBy(sql`${leadsTable.created_at} DESC`)
      .limit(5);

    const limit = limits.monthly_message_limit;
    res.json({
      messages_used: messagesUsed,
      messages_remaining: Math.max(0, limit - messagesUsed),
      messages_limit: limit,
      leads_captured: Number(leadCount?.count ?? 0),
      active_rules: Number(ruleCount?.count ?? 0),
      open_conversations: Number(convCount?.count ?? 0),
      plan: ws.plan,
      recent_conversations: recentConvs,
      recent_leads: recentLeads,
    });
  } catch (err) { req.log.error({ err }); res.status(500).json({ error: "Internal error" }); }
});

export default router;
