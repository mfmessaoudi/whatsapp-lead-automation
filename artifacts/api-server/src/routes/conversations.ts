import { Router } from "express";
import { db, conversationsTable, messagesTable, leadsTable, workspacesTable, workspaceMembersTable, whatsappSettingsTable, subscriptionsTable } from "@workspace/db";
import { eq, and, ilike, sql, count } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";
import { UpdateConversationBody, ReplyToConversationBody } from "@workspace/api-zod";
import { sendWhatsappMessage } from "../lib/whatsapp";
import { getBillingMonth } from "../lib/plans";

const router = Router();

async function checkAccess(workspaceId: string, userId: string) {
  const [ws] = await db.select().from(workspacesTable).where(eq(workspacesTable.id, workspaceId)).limit(1);
  if (!ws) return null;
  if (ws.owner_id === userId) return ws;
  const [m] = await db.select().from(workspaceMembersTable)
    .where(and(eq(workspaceMembersTable.workspace_id, workspaceId), eq(workspaceMembersTable.user_id, userId))).limit(1);
  return m ? ws : null;
}

router.get("/workspaces/:workspaceId/conversations", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkAccess(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }
    let query = db.select().from(conversationsTable)
      .where(eq(conversationsTable.workspace_id, req.params.workspaceId!))
      .$dynamic();

    const statusFilter = req.query.status as string | undefined;
    if (statusFilter === "open" || statusFilter === "closed") {
      query = db.select().from(conversationsTable)
        .where(and(eq(conversationsTable.workspace_id, req.params.workspaceId!), eq(conversationsTable.status, statusFilter)))
        .$dynamic();
    }

    const convs = await query.orderBy(sql`${conversationsTable.last_message_at} DESC`);
    res.json(convs);
  } catch (err) { req.log.error({ err }); res.status(500).json({ error: "Internal error" }); }
});

router.get("/workspaces/:workspaceId/conversations/:conversationId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkAccess(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }
    const [conv] = await db.select().from(conversationsTable)
      .where(and(eq(conversationsTable.id, req.params.conversationId!), eq(conversationsTable.workspace_id, req.params.workspaceId!)))
      .limit(1);
    if (!conv) { res.status(404).json({ error: "Not found" }); return; }
    const messages = await db.select().from(messagesTable)
      .where(eq(messagesTable.conversation_id, req.params.conversationId!))
      .orderBy(sql`${messagesTable.created_at} ASC`);
    const [lead] = await db.select().from(leadsTable)
      .where(and(eq(leadsTable.workspace_id, req.params.workspaceId!), eq(leadsTable.phone, conv.customer_phone)))
      .limit(1);
    res.json({ conversation: conv, messages, lead: lead ?? null });
  } catch (err) { req.log.error({ err }); res.status(500).json({ error: "Internal error" }); }
});

router.patch("/workspaces/:workspaceId/conversations/:conversationId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkAccess(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }
    const body = UpdateConversationBody.parse(req.body);
    const [updated] = await db.update(conversationsTable)
      .set(body as any)
      .where(and(eq(conversationsTable.id, req.params.conversationId!), eq(conversationsTable.workspace_id, req.params.workspaceId!)))
      .returning();
    if (!updated) { res.status(404).json({ error: "Not found" }); return; }
    res.json(updated);
  } catch (err) { req.log.error({ err }); res.status(400).json({ error: "Invalid request" }); }
});

router.post("/workspaces/:workspaceId/conversations/:conversationId/reply", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkAccess(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }
    const body = ReplyToConversationBody.parse(req.body);
    const [conv] = await db.select().from(conversationsTable)
      .where(and(eq(conversationsTable.id, req.params.conversationId!), eq(conversationsTable.workspace_id, req.params.workspaceId!)))
      .limit(1);
    if (!conv) { res.status(404).json({ error: "Not found" }); return; }

    const [settings] = await db.select().from(whatsappSettingsTable)
      .where(eq(whatsappSettingsTable.workspace_id, req.params.workspaceId!)).limit(1);
    const [sub] = await db.select().from(subscriptionsTable)
      .where(eq(subscriptionsTable.workspace_id, req.params.workspaceId!)).limit(1);

    const billingMonth = getBillingMonth();
    const [usageRow] = await db.select({ total: count() }).from(messagesTable)
      .where(and(eq(messagesTable.workspace_id, req.params.workspaceId!), eq(messagesTable.billing_month, billingMonth)));
    const used = Number(usageRow?.total ?? 0);
    const limit = sub?.monthly_message_limit ?? 50;

    if (used >= limit) {
      const [msg] = await db.insert(messagesTable).values({
        workspace_id: req.params.workspaceId!,
        conversation_id: conv.id,
        direction: "outbound",
        phone_number: conv.customer_phone,
        message_body: body.message,
        status: "limit_exceeded",
        billing_month: billingMonth,
      }).returning();
      res.json(msg);
      return;
    }

    let sent = false;
    if (settings) {
      sent = await sendWhatsappMessage({
        provider: settings.provider,
        phoneNumberId: settings.phone_number_id ?? "",
        toPhone: conv.customer_phone,
        message: body.message,
        accessToken: settings.access_token_encrypted ?? "mock",
      });
    }

    const [msg] = await db.insert(messagesTable).values({
      workspace_id: req.params.workspaceId!,
      conversation_id: conv.id,
      direction: "outbound",
      phone_number: conv.customer_phone,
      message_body: body.message,
      status: sent ? "delivered" : "pending",
      billing_month: billingMonth,
    }).returning();

    await db.update(conversationsTable)
      .set({ last_message: body.message, last_message_at: new Date() })
      .where(eq(conversationsTable.id, conv.id));

    res.json(msg);
  } catch (err) { req.log.error({ err }); res.status(400).json({ error: "Invalid request" }); }
});

export default router;
