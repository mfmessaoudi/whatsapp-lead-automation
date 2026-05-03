import { Router } from "express";
import { db, usersTable, workspacesTable, workspaceMembersTable, subscriptionsTable, messagesTable } from "@workspace/db";
import { eq, count, ilike, sql, gte } from "drizzle-orm";
import { requireAdmin, type AuthRequest } from "../lib/auth";
import { AdminUpdateWorkspaceBody, AdminListUsersQueryParams } from "@workspace/api-zod";
import { PLAN_LIMITS } from "../lib/plans";

const router = Router();

router.get("/admin/users", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const params = AdminListUsersQueryParams.parse(req.query);
    const page = params.page ?? 1;
    const limit = params.limit ?? 20;
    const offset = (page - 1) * limit;

    const allUsers = await db.select().from(usersTable);
    const filtered = params.search
      ? allUsers.filter(u => u.email.toLowerCase().includes(params.search!.toLowerCase()) || u.full_name?.toLowerCase().includes(params.search!.toLowerCase()))
      : allUsers;

    const paginated = filtered.slice(offset, offset + limit);
    const usersWithCounts = await Promise.all(paginated.map(async user => {
      const [{ c }] = await db.select({ c: count() }).from(workspacesTable).where(eq(workspacesTable.owner_id, user.id));
      return { id: user.id, email: user.email, full_name: user.full_name, role: user.role, workspaces_count: Number(c), created_at: user.created_at?.toISOString() };
    }));

    res.json({ users: usersWithCounts, total: filtered.length, page, limit });
  } catch (err) { req.log.error({ err }); res.status(500).json({ error: "Internal error" }); }
});

router.get("/admin/workspaces", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const workspaces = await db.select().from(workspacesTable);
    const since = new Date();
    since.setMonth(since.getMonth() - 1);
    const result = await Promise.all(workspaces.map(async ws => {
      const owner = await db.select({ email: usersTable.email }).from(usersTable).where(eq(usersTable.id, ws.owner_id)).limit(1);
      const [{ mc }] = await db.select({ mc: count() }).from(messagesTable).where(eq(messagesTable.workspace_id, ws.id));
      const [{ mbc }] = await db.select({ mbc: count() }).from(workspaceMembersTable).where(eq(workspaceMembersTable.workspace_id, ws.id));
      return {
        id: ws.id,
        name: ws.name,
        owner_email: owner[0]?.email ?? "",
        plan: ws.plan,
        status: ws.status,
        messages_this_month: Number(mc),
        members_count: Number(mbc),
        created_at: ws.created_at?.toISOString(),
      };
    }));
    res.json(result);
  } catch (err) { req.log.error({ err }); res.status(500).json({ error: "Internal error" }); }
});

router.patch("/admin/workspaces/:workspaceId", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const body = AdminUpdateWorkspaceBody.parse(req.body);
    const updateData: Record<string, unknown> = {};
    if (body.plan) updateData.plan = body.plan;
    if (body.status) updateData.status = body.status;
    const [updated] = await db.update(workspacesTable).set(updateData as any)
      .where(eq(workspacesTable.id, req.params.workspaceId!)).returning();
    if (!updated) { res.status(404).json({ error: "Not found" }); return; }
    if (body.plan) {
      const limits = PLAN_LIMITS[body.plan as keyof typeof PLAN_LIMITS];
      await db.update(subscriptionsTable).set({
        plan: body.plan,
        monthly_message_limit: limits.monthly_message_limit,
        max_rules: limits.max_rules === -1 ? 999 : limits.max_rules,
        max_team_members: limits.max_team_members === -1 ? 999 : limits.max_team_members,
        updated_at: new Date(),
      }).where(eq(subscriptionsTable.workspace_id, req.params.workspaceId!));
    }
    const owner = await db.select({ email: usersTable.email }).from(usersTable).where(eq(usersTable.id, updated.owner_id)).limit(1);
    const [{ mc }] = await db.select({ mc: count() }).from(messagesTable).where(eq(messagesTable.workspace_id, updated.id));
    const [{ mbc }] = await db.select({ mbc: count() }).from(workspaceMembersTable).where(eq(workspaceMembersTable.workspace_id, updated.id));
    res.json({
      id: updated.id,
      name: updated.name,
      owner_email: owner[0]?.email ?? "",
      plan: updated.plan,
      status: updated.status,
      messages_this_month: Number(mc),
      members_count: Number(mbc),
      created_at: updated.created_at?.toISOString(),
    });
  } catch (err) { req.log.error({ err }); res.status(400).json({ error: "Invalid request" }); }
});

router.get("/admin/subscriptions", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const subs = await db.select().from(subscriptionsTable);
    const result = await Promise.all(subs.map(async sub => {
      const [ws] = await db.select().from(workspacesTable).where(eq(workspacesTable.id, sub.workspace_id)).limit(1);
      return {
        id: sub.id,
        workspace_id: sub.workspace_id,
        workspace_name: ws?.name ?? "",
        plan: sub.plan,
        status: sub.status,
        current_period_end: sub.current_period_end?.toISOString() ?? null,
        stripe_subscription_id: sub.stripe_subscription_id,
      };
    }));
    res.json(result);
  } catch (err) { req.log.error({ err }); res.status(500).json({ error: "Internal error" }); }
});

router.get("/admin/stats", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const [{ totalUsers }] = await db.select({ totalUsers: count() }).from(usersTable);
    const [{ totalWorkspaces }] = await db.select({ totalWorkspaces: count() }).from(workspacesTable);
    const allSubs = await db.select().from(subscriptionsTable);
    const activeSubs = allSubs.filter(s => s.status === "active" && s.plan !== "free").length;
    const since = new Date();
    since.setMonth(since.getMonth() - 1);
    const [{ msgCount }] = await db.select({ msgCount: count() }).from(messagesTable)
      .where(gte(messagesTable.created_at, since));
    const planBreakdown: Record<string, number> = {};
    for (const sub of allSubs) {
      planBreakdown[sub.plan] = (planBreakdown[sub.plan] ?? 0) + 1;
    }
    res.json({
      total_users: Number(totalUsers),
      total_workspaces: Number(totalWorkspaces),
      active_subscriptions: activeSubs,
      total_messages_this_month: Number(msgCount),
      revenue_this_month: activeSubs * 29,
      plan_breakdown: planBreakdown,
    });
  } catch (err) { req.log.error({ err }); res.status(500).json({ error: "Internal error" }); }
});

export default router;
