import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Users, Search, Download, Pencil, Phone, MessageSquare } from "lucide-react";
import { getAuthHeaders, getWorkspaceId } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface Lead {
  id: string;
  phone: string;
  name?: string;
  first_message?: string;
  source?: string;
  status: "new" | "contacted" | "converted" | "lost";
  notes?: string;
  created_at: string;
}

const statusColors: Record<string, string> = {
  new: "bg-amber-500/10 text-amber-600",
  contacted: "bg-blue-500/10 text-blue-600",
  converted: "bg-green-500/10 text-green-600",
  lost: "bg-rose-500/10 text-rose-600",
};

export default function Leads() {
  const workspaceId = getWorkspaceId();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editing, setEditing] = useState<Lead | null>(null);
  const [editForm, setEditForm] = useState<{ name: string; status: string; notes: string }>({ name: "", status: "new", notes: "" });

  const { data: leads = [], isLoading } = useQuery<Lead[]>({
    queryKey: ["leads", workspaceId, statusFilter],
    queryFn: async () => {
      const params = statusFilter !== "all" ? `?status=${statusFilter}` : "";
      const res = await fetch(`/api/workspaces/${workspaceId}/leads${params}`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!workspaceId,
  });

  const updateLead = useMutation({
    mutationFn: async ({ id, ...data }: { id: string; name?: string; status?: string; notes?: string }) => {
      const res = await fetch(`/api/workspaces/${workspaceId}/leads/${id}`, {
        method: "PATCH",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["leads", workspaceId] }); setEditing(null); toast({ title: "Lead updated" }); },
    onError: () => toast({ title: "Failed to update lead", variant: "destructive" }),
  });

  function openEdit(lead: Lead) {
    setEditing(lead);
    setEditForm({ name: lead.name ?? "", status: lead.status, notes: lead.notes ?? "" });
  }

  async function handleExport() {
    const res = await fetch(`/api/workspaces/${workspaceId}/leads/export`, { headers: getAuthHeaders() });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "leads.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  const filtered = leads.filter(l =>
    l.phone.includes(search) || l.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Leads</h1>
            <p className="text-muted-foreground text-sm mt-1">{leads.length} total leads captured from WhatsApp</p>
          </div>
          <Button variant="outline" size="sm" onClick={handleExport} data-testid="button-export">
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
        </div>

        {/* Filters */}
        <div className="flex gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input placeholder="Search by name or phone..." className="pl-8" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40" data-testid="select-status-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="contacted">Contacted</SelectItem>
              <SelectItem value="converted">Converted</SelectItem>
              <SelectItem value="lost">Lost</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Status summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {["new", "contacted", "converted", "lost"].map(status => {
            const count = leads.filter(l => l.status === status).length;
            return (
              <button
                key={status}
                onClick={() => setStatusFilter(statusFilter === status ? "all" : status)}
                className={`p-3 rounded-xl border text-left transition-colors ${statusFilter === status ? "border-primary bg-primary/5" : "border-border bg-card hover:border-primary/20"}`}
              >
                <div className="text-xl font-bold">{count}</div>
                <div className={`text-xs font-medium capitalize px-1.5 py-0.5 rounded-full inline-block mt-1 ${statusColors[status]}`}>{status}</div>
              </button>
            );
          })}
        </div>

        {/* Leads table */}
        {isLoading ? (
          <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-16 bg-muted animate-pulse rounded-xl" />)}</div>
        ) : filtered.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center py-16 text-center">
              <Users className="w-10 h-10 mb-3 text-muted-foreground/30" />
              <h3 className="font-semibold mb-1">No leads found</h3>
              <p className="text-sm text-muted-foreground">Leads appear here when customers message your WhatsApp number.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {filtered.map(lead => (
              <div key={lead.id} className="bg-card border border-border rounded-xl p-4 flex items-start gap-4 hover:border-primary/20 transition-colors">
                <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-sm font-semibold text-blue-500 flex-shrink-0">
                  {(lead.name ?? lead.phone)[0]?.toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-2 flex-wrap">
                    <p className="font-semibold text-sm">{lead.name ?? "Unknown"}</p>
                    <Badge variant="secondary" className={`text-[10px] ${statusColors[lead.status]}`}>{lead.status}</Badge>
                    {lead.source && <Badge variant="outline" className="text-[10px]">{lead.source}</Badge>}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <Phone className="w-3 h-3 text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">{lead.phone}</p>
                  </div>
                  {lead.first_message && (
                    <p className="text-xs text-muted-foreground mt-1 flex items-start gap-1">
                      <MessageSquare className="w-3 h-3 mt-0.5 flex-shrink-0" />
                      <span className="line-clamp-1">{lead.first_message}</span>
                    </p>
                  )}
                  {lead.notes && <p className="text-xs text-muted-foreground/70 mt-1 italic line-clamp-1">{lead.notes}</p>}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <p className="text-[10px] text-muted-foreground">{new Date(lead.created_at).toLocaleDateString()}</p>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(lead)} data-testid={`button-edit-lead-${lead.id}`}>
                    <Pencil className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={!!editing} onOpenChange={() => setEditing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Lead</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Name</Label>
              <Input value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} placeholder="Customer name" className="mt-1.5" />
            </div>
            <div>
              <Label>Status</Label>
              <Select value={editForm.status} onValueChange={v => setEditForm(f => ({ ...f, status: v }))}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="new">New</SelectItem>
                  <SelectItem value="contacted">Contacted</SelectItem>
                  <SelectItem value="converted">Converted</SelectItem>
                  <SelectItem value="lost">Lost</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea value={editForm.notes} onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))} placeholder="Internal notes..." className="mt-1.5 resize-none" rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={() => editing && updateLead.mutate({ id: editing.id, name: editForm.name || undefined, status: editForm.status, notes: editForm.notes || undefined })} disabled={updateLead.isPending}>
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
