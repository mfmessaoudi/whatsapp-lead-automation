import { Router } from "express";
import { db, whatsappSettingsTable, workspacesTable, workspaceMembersTable, messagesTable, conversationsTable, autoReplyRulesTable, leadsTable, subscriptionsTable } from "@workspace/db";
import { eq, and, count } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";
import { UpsertWhatsappSettingsBody } from "@workspace/api-zod";
import { sendWhatsappMessage } from "../lib/whatsapp";
import { getBillingMonth } from "../lib/plans";

const router = Router();

async function checkWorkspaceAccess(workspaceId: string, userId: string) {
  const [ws] = await db.select().from(workspacesTable).where(eq(workspacesTable.id, workspaceId)).limit(1);
  if (!ws) return null;
  if (ws.owner_id === userId) return ws;
  const [member] = await db.select().from(workspaceMembersTable)
    .where(and(eq(workspaceMembersTable.workspace_id, workspaceId), eq(workspaceMembersTable.user_id, userId))).limit(1);
  return member ? ws : null;
}

router.get("/workspaces/:workspaceId/whatsapp-settings", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkWorkspaceAccess(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }
    const [settings] = await db.select().from(whatsappSettingsTable)
      .where(eq(whatsappSettingsTable.workspace_id, req.params.workspaceId!)).limit(1);
    if (!settings) { res.status(404).json({ error: "Not configured" }); return; }
    res.json({
      id: settings.id,
      workspace_id: settings.workspace_id,
      provider: settings.provider,
      phone_number_id: settings.phone_number_id,
      phone_number: settings.phone_number,
      has_access_token: !!settings.access_token_encrypted,
      webhook_verify_token: settings.webhook_verify_token,
      default_reply: settings.default_reply,
      created_at: settings.created_at?.toISOString(),
      updated_at: settings.updated_at?.toISOString(),
    });
  } catch (err) { req.log.error({ err }); res.status(500).json({ error: "Internal error" }); }
});

router.put("/workspaces/:workspaceId/whatsapp-settings", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkWorkspaceAccess(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }
    const body = UpsertWhatsappSettingsBody.parse(req.body);
    const existing = await db.select().from(whatsappSettingsTable)
      .where(eq(whatsappSettingsTable.workspace_id, req.params.workspaceId!)).limit(1);

    const updateData: Record<string, unknown> = {
      provider: body.provider,
      phone_number_id: body.phone_number_id,
      phone_number: body.phone_number,
      webhook_verify_token: body.webhook_verify_token,
      default_reply: body.default_reply,
      updated_at: new Date(),
    };
    if (body.access_token) {
      updateData.access_token_encrypted = body.access_token;
    }

    let settings;
    if (existing.length > 0) {
      const [s] = await db.update(whatsappSettingsTable).set(updateData as any)
        .where(eq(whatsappSettingsTable.workspace_id, req.params.workspaceId!)).returning();
      settings = s;
    } else {
      const [s] = await db.insert(whatsappSettingsTable).values({
        workspace_id: req.params.workspaceId!,
        provider: body.provider,
        phone_number_id: body.phone_number_id,
        phone_number: body.phone_number,
        access_token_encrypted: body.access_token,
        webhook_verify_token: body.webhook_verify_token,
        default_reply: body.default_reply,
      }).returning();
      settings = s;
    }

    res.json({
      id: settings.id,
      workspace_id: settings.workspace_id,
      provider: settings.provider,
      phone_number_id: settings.phone_number_id,
      phone_number: settings.phone_number,
      has_access_token: !!settings.access_token_encrypted,
      webhook_verify_token: settings.webhook_verify_token,
      default_reply: settings.default_reply,
    });
  } catch (err) { req.log.error({ err }); res.status(400).json({ error: "Invalid request" }); }
});

// Webhook verification (GET)
router.get("/whatsapp/webhook", async (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];
  if (mode === "subscribe") {
    const [settings] = await db.select().from(whatsappSettingsTable)
      .where(eq(whatsappSettingsTable.webhook_verify_token, token as string)).limit(1);
    if (settings) {
      res.status(200).send(challenge);
      return;
    }
  }
  res.status(403).json({ error: "Forbidden" });
});

// Webhook receive (POST)
router.post("/whatsapp/webhook", async (req, res) => {
  try {
    const body = req.body as Record<string, unknown>;
    const entry = (body.entry as any[])?.[0];
    const change = entry?.changes?.[0];
    const value = change?.value;
    if (!value) { res.status(200).json({ ok: true }); return; }

    const phoneNumberId = value.metadata?.phone_number_id;
    const messages = value.messages as any[] | undefined;
    if (!messages?.length) { res.status(200).json({ ok: true }); return; }

    const [settings] = await db.select().from(whatsappSettingsTable)
      .where(eq(whatsappSettingsTable.phone_number_id, phoneNumberId)).limit(1);
    if (!settings) { res.status(200).json({ ok: true }); return; }

    const workspaceId = settings.workspace_id;
    const [sub] = await db.select().from(subscriptionsTable)
      .where(eq(subscriptionsTable.workspace_id, workspaceId)).limit(1);

    const billingMonth = getBillingMonth();
    const [usageRow] = await db.select({ total: count() }).from(messagesTable)
      .where(and(eq(messagesTable.workspace_id, workspaceId), eq(messagesTable.billing_month, billingMonth)));
    const used = Number(usageRow?.total ?? 0);
    const limit = sub?.monthly_message_limit ?? 50;
    const limitExceeded = used >= limit;

    for (const msg of messages) {
      const fromPhone = msg.from;
      const msgText = msg.text?.body ?? "";

      // Find or create conversation
      let [conv] = await db.select().from(conversationsTable)
        .where(and(eq(conversationsTable.workspace_id, workspaceId), eq(conversationsTable.customer_phone, fromPhone)))
        .limit(1);

      if (!conv) {
        const [newConv] = await db.insert(conversationsTable).values({
          workspace_id: workspaceId,
          customer_phone: fromPhone,
          status: "open",
          last_message: msgText,
          last_message_at: new Date(),
        }).returning();
        conv = newConv;

        // Create lead
        await db.insert(leadsTable).values({
          workspace_id: workspaceId,
          phone: fromPhone,
          first_message: msgText,
          source: "whatsapp",
          status: "new",
        }).onConflictDoNothing();
      } else {
        await db.update(conversationsTable)
          .set({ last_message: msgText, last_message_at: new Date() })
          .where(eq(conversationsTable.id, conv.id));
      }

      // Store inbound message
      await db.insert(messagesTable).values({
        workspace_id: workspaceId,
        conversation_id: conv.id,
        direction: "inbound",
        provider: settings.provider,
        phone_number: fromPhone,
        message_body: msgText,
        status: "delivered",
        billing_month: billingMonth,
      });

      if (limitExceeded) {
        await db.insert(messagesTable).values({
          workspace_id: workspaceId,
          conversation_id: conv.id,
          direction: "outbound",
          provider: settings.provider,
          phone_number: fromPhone,
          message_body: "[limit exceeded]",
          status: "limit_exceeded",
          billing_month: billingMonth,
        });
        continue;
      }

      // Find matching auto-reply rule
      const rules = await db.select().from(autoReplyRulesTable)
        .where(and(eq(autoReplyRulesTable.workspace_id, workspaceId), eq(autoReplyRulesTable.is_active, true)));

      const matchingRule = rules
        .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0))
        .find(rule => {
          if (rule.match_type === "exact") return msgText.toLowerCase() === rule.keyword.toLowerCase();
          return msgText.toLowerCase().includes(rule.keyword.toLowerCase());
        });

      const replyText = matchingRule?.reply_message ?? settings.default_reply;
      if (replyText) {
        const sent = await sendWhatsappMessage({
          provider: settings.provider,
          phoneNumberId: settings.phone_number_id ?? "",
          toPhone: fromPhone,
          message: replyText,
          accessToken: settings.access_token_encrypted ?? "mock",
        });

        await db.insert(messagesTable).values({
          workspace_id: workspaceId,
          conversation_id: conv.id,
          direction: "outbound",
          provider: settings.provider,
          phone_number: fromPhone,
          message_body: replyText,
          status: sent ? "delivered" : "failed",
          billing_month: billingMonth,
        });
      }
    }

    res.status(200).json({ ok: true });
  } catch (err) {
    (req as any).log?.error({ err }, "Webhook error");
    res.status(200).json({ ok: true });
  }
});

export default router;
