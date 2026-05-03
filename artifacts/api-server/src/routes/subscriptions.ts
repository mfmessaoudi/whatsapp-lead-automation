import { Router } from "express";
import { db, subscriptionsTable, workspacesTable, workspaceMembersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";
import { CreateCheckoutSessionBody } from "@workspace/api-zod";
import { PLAN_LIMITS, STRIPE_PRICE_IDS } from "../lib/plans";

const router = Router();

async function checkAccess(workspaceId: string, userId: string) {
  const [ws] = await db.select().from(workspacesTable).where(eq(workspacesTable.id, workspaceId)).limit(1);
  if (!ws) return null;
  if (ws.owner_id === userId) return ws;
  const [m] = await db.select().from(workspaceMembersTable)
    .where(and(eq(workspaceMembersTable.workspace_id, workspaceId), eq(workspaceMembersTable.user_id, userId))).limit(1);
  return m ? ws : null;
}

router.get("/workspaces/:workspaceId/subscription", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkAccess(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }
    let [sub] = await db.select().from(subscriptionsTable)
      .where(eq(subscriptionsTable.workspace_id, req.params.workspaceId!)).limit(1);
    if (!sub) {
      const [created] = await db.insert(subscriptionsTable).values({
        workspace_id: req.params.workspaceId!,
        plan: ws.plan ?? "free",
        status: "active",
        monthly_message_limit: 50,
        max_rules: 3,
        max_team_members: 1,
      }).returning();
      sub = created;
    }
    res.json({ ...sub, plan: ws.plan ?? sub.plan });
  } catch (err) { req.log.error({ err }); res.status(500).json({ error: "Internal error" }); }
});

router.post("/workspaces/:workspaceId/subscription/checkout", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkAccess(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }
    const body = CreateCheckoutSessionBody.parse(req.body);
    const stripeKey = process.env["STRIPE_SECRET_KEY"];
    if (!stripeKey) {
      res.json({ url: `${body.success_url ?? "/dashboard/billing"}?demo=true`, session_id: "demo" });
      return;
    }
    const Stripe = (await import("stripe")).default;
    const stripe = new Stripe(stripeKey);
    const priceId = STRIPE_PRICE_IDS[body.plan];
    if (!priceId) { res.status(400).json({ error: "Invalid plan or price not configured" }); return; }
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: body.success_url ?? `${process.env["APP_URL"] ?? ""}/dashboard/billing?success=true`,
      cancel_url: body.cancel_url ?? `${process.env["APP_URL"] ?? ""}/dashboard/billing`,
      metadata: { workspace_id: req.params.workspaceId! },
    });
    res.json({ url: session.url!, session_id: session.id });
  } catch (err) { req.log.error({ err }); res.status(500).json({ error: "Internal error" }); }
});

router.post("/stripe/webhook", async (req, res) => {
  try {
    const stripeKey = process.env["STRIPE_SECRET_KEY"];
    const webhookSecret = process.env["STRIPE_WEBHOOK_SECRET"];
    if (!stripeKey || !webhookSecret) { res.status(200).json({ ok: true }); return; }
    const Stripe = (await import("stripe")).default;
    const stripe = new Stripe(stripeKey);
    const sig = req.headers["stripe-signature"] as string;
    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch { res.status(400).json({ error: "Invalid signature" }); return; }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as any;
      const workspaceId = session.metadata?.workspace_id;
      const plan = session.metadata?.plan ?? "starter";
      if (workspaceId) {
        const limits = PLAN_LIMITS[plan as keyof typeof PLAN_LIMITS] ?? PLAN_LIMITS.starter;
        await db.update(workspacesTable).set({
          plan: plan as any,
          stripe_customer_id: session.customer,
          stripe_subscription_id: session.subscription,
        }).where(eq(workspacesTable.id, workspaceId));
        await db.update(subscriptionsTable).set({
          plan,
          status: "active",
          stripe_subscription_id: session.subscription,
          monthly_message_limit: limits.monthly_message_limit,
          max_rules: limits.max_rules === -1 ? 999 : limits.max_rules,
          max_team_members: limits.max_team_members === -1 ? 999 : limits.max_team_members,
          updated_at: new Date(),
        }).where(eq(subscriptionsTable.workspace_id, workspaceId));
      }
    }

    if (event.type === "customer.subscription.deleted") {
      const sub = event.data.object as any;
      await db.update(workspacesTable).set({ plan: "free" })
        .where(eq(workspacesTable.stripe_subscription_id, sub.id));
    }

    res.json({ ok: true });
  } catch (err) {
    (req as any).log?.error({ err }, "Stripe webhook error");
    res.status(500).json({ error: "Internal error" });
  }
});

export default router;
