import { Router } from "express";
import { db, leadsTable, workspacesTable, workspaceMembersTable } from "@workspace/db";
import { eq, and, ilike, or } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth";
import { UpdateLeadBody } from "@workspace/api-zod";

const router = Router();

async function checkAccess(workspaceId: string, userId: string) {
  const [ws] = await db.select().from(workspacesTable).where(eq(workspacesTable.id, workspaceId)).limit(1);
  if (!ws) return null;
  if (ws.owner_id === userId) return ws;
  const [m] = await db.select().from(workspaceMembersTable)
    .where(and(eq(workspaceMembersTable.workspace_id, workspaceId), eq(workspaceMembersTable.user_id, userId))).limit(1);
  return m ? ws : null;
}

router.get("/workspaces/:workspaceId/leads", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkAccess(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }
    const statusFilter = req.query.status as string | undefined;
    const search = req.query.search as string | undefined;

    let leads;
    const conditions: ReturnType<typeof eq>[] = [eq(leadsTable.workspace_id, req.params.workspaceId!)];
    if (statusFilter && ["new","contacted","converted","lost"].includes(statusFilter)) {
      conditions.push(eq(leadsTable.status, statusFilter as any));
    }
    leads = await db.select().from(leadsTable).where(and(...conditions));
    if (search) {
      leads = leads.filter(l =>
        l.name?.toLowerCase().includes(search.toLowerCase()) ||
        l.phone?.includes(search)
      );
    }
    leads.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    res.json(leads);
  } catch (err) { req.log.error({ err }); res.status(500).json({ error: "Internal error" }); }
});

router.patch("/workspaces/:workspaceId/leads/:leadId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkAccess(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }
    const body = UpdateLeadBody.parse(req.body);
    const [lead] = await db.update(leadsTable)
      .set({ ...body as any, updated_at: new Date() })
      .where(and(eq(leadsTable.id, req.params.leadId!), eq(leadsTable.workspace_id, req.params.workspaceId!)))
      .returning();
    if (!lead) { res.status(404).json({ error: "Not found" }); return; }
    res.json(lead);
  } catch (err) { req.log.error({ err }); res.status(400).json({ error: "Invalid request" }); }
});

router.get("/workspaces/:workspaceId/leads/export", requireAuth, async (req: AuthRequest, res) => {
  try {
    const ws = await checkAccess(req.params.workspaceId!, req.user!.id);
    if (!ws) { res.status(404).json({ error: "Not found" }); return; }
    const leads = await db.select().from(leadsTable).where(eq(leadsTable.workspace_id, req.params.workspaceId!));
    const header = "id,name,phone,source,first_message,status,notes,created_at\n";
    const rows = leads.map(l =>
      [l.id, l.name ?? "", l.phone, l.source ?? "", `"${(l.first_message ?? "").replace(/"/g, '""')}"`, l.status, `"${(l.notes ?? "").replace(/"/g, '""')}"`, l.created_at?.toISOString()].join(",")
    ).join("\n");
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=leads.csv");
    res.send(header + rows);
  } catch (err) { req.log.error({ err }); res.status(500).json({ error: "Internal error" }); }
});

export default router;
