import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Pencil, Trash2, Zap, GripVertical } from "lucide-react";
import { getAuthHeaders, getWorkspaceId } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface Rule {
  id: string;
  name: string;
  keyword: string;
  match_type: "contains" | "exact";
  reply_message: string;
  priority: number;
  is_active: boolean;
}

type MatchType = "contains" | "exact";
const emptyForm = { name: "", keyword: "", match_type: "contains" as MatchType, reply_message: "", priority: 0, is_active: true };

export default function Rules() {
  const workspaceId = getWorkspaceId();
  const qc = useQueryClient();
  const { toast } = useToast();
  const [showDialog, setShowDialog] = useState(false);
  const [editing, setEditing] = useState<Rule | null>(null);
  const [form, setForm] = useState(emptyForm);

  const { data: rules = [], isLoading } = useQuery<Rule[]>({
    queryKey: ["rules", workspaceId],
    queryFn: async () => {
      const res = await fetch(`/api/workspaces/${workspaceId}/rules`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!workspaceId,
  });

  const createRule = useMutation({
    mutationFn: async (data: typeof emptyForm) => {
      const res = await fetch(`/api/workspaces/${workspaceId}/rules`, {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["rules", workspaceId] }); setShowDialog(false); toast({ title: "Rule created" }); },
    onError: () => toast({ title: "Failed to create rule", variant: "destructive" }),
  });

  const updateRule = useMutation({
    mutationFn: async ({ id, ...data }: Partial<Rule> & { id: string }) => {
      const res = await fetch(`/api/workspaces/${workspaceId}/rules/${id}`, {
        method: "PATCH",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["rules", workspaceId] }); setShowDialog(false); toast({ title: "Rule updated" }); },
    onError: () => toast({ title: "Failed to update rule", variant: "destructive" }),
  });

  const deleteRule = useMutation({
    mutationFn: async (id: string) => {
      await fetch(`/api/workspaces/${workspaceId}/rules/${id}`, { method: "DELETE", headers: getAuthHeaders() });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["rules", workspaceId] }); toast({ title: "Rule deleted" }); },
  });

  function openCreate() { setEditing(null); setForm(emptyForm); setShowDialog(true); }
  function openEdit(rule: Rule) { setEditing(rule); setForm({ name: rule.name, keyword: rule.keyword, match_type: rule.match_type, reply_message: rule.reply_message, priority: rule.priority, is_active: rule.is_active }); setShowDialog(true); }

  function handleSubmit() {
    if (editing) updateRule.mutate({ id: editing.id, ...form });
    else createRule.mutate(form);
  }

  const sorted = [...rules].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));

  return (
    <DashboardLayout>
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Auto-Reply Rules</h1>
            <p className="text-muted-foreground text-sm mt-1">Create keyword triggers that automatically respond to customers.</p>
          </div>
          <Button onClick={openCreate} data-testid="button-create-rule">
            <Plus className="w-4 h-4 mr-2" />
            New Rule
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-20 bg-muted animate-pulse rounded-xl" />)}</div>
        ) : sorted.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                <Zap className="w-7 h-7 text-primary" />
              </div>
              <h3 className="font-semibold text-lg mb-2">No rules yet</h3>
              <p className="text-muted-foreground text-sm mb-6 max-w-sm">
                Create your first auto-reply rule to automatically respond when customers send specific keywords.
              </p>
              <Button onClick={openCreate}>
                <Plus className="w-4 h-4 mr-2" />
                Create first rule
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {sorted.map(rule => (
              <div key={rule.id} className="bg-card border border-border rounded-xl p-4 flex items-start gap-4 hover:border-primary/20 transition-colors">
                <div className="text-muted-foreground/30 mt-1 cursor-grab">
                  <GripVertical className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="font-semibold text-sm">{rule.name}</span>
                    <Badge variant="outline" className="text-[10px] font-mono">{rule.match_type}</Badge>
                    {rule.priority > 0 && <Badge variant="secondary" className="text-[10px]">Priority {rule.priority}</Badge>}
                    {!rule.is_active && <Badge variant="secondary" className="text-[10px] bg-muted text-muted-foreground">Inactive</Badge>}
                  </div>
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <code className="text-xs bg-muted px-2 py-0.5 rounded font-mono text-primary">"{rule.keyword}"</code>
                    <span className="text-muted-foreground text-xs">→</span>
                    <span className="text-xs text-muted-foreground line-clamp-1 max-w-xs">{rule.reply_message}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Switch
                    checked={rule.is_active}
                    onCheckedChange={(checked) => updateRule.mutate({ id: rule.id, is_active: checked })}
                  />
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(rule)}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => { if (confirm("Delete this rule?")) deleteRule.mutate(rule.id); }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Rule" : "New Auto-Reply Rule"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Rule name</Label>
              <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Pricing inquiry" className="mt-1.5" data-testid="input-rule-name" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Keyword trigger</Label>
                <Input value={form.keyword} onChange={e => setForm(f => ({ ...f, keyword: e.target.value }))} placeholder="price" className="mt-1.5 font-mono" data-testid="input-rule-keyword" />
              </div>
              <div>
                <Label>Match type</Label>
                <Select value={form.match_type} onValueChange={(v: any) => setForm(f => ({ ...f, match_type: v }))}>
                  <SelectTrigger className="mt-1.5" data-testid="select-match-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="contains">Contains</SelectItem>
                    <SelectItem value="exact">Exact match</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Reply message</Label>
              <Textarea
                value={form.reply_message}
                onChange={e => setForm(f => ({ ...f, reply_message: e.target.value }))}
                placeholder="Our pricing starts at $29/month. Visit our website for more info!"
                className="mt-1.5 resize-none"
                rows={4}
                data-testid="textarea-reply"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Priority (higher = first match)</Label>
                <Input
                  type="number"
                  value={form.priority}
                  onChange={e => setForm(f => ({ ...f, priority: parseInt(e.target.value) || 0 }))}
                  className="mt-1.5"
                />
              </div>
              <div className="flex items-end pb-0.5">
                <div className="flex items-center gap-2">
                  <Switch checked={form.is_active} onCheckedChange={v => setForm(f => ({ ...f, is_active: v }))} id="active-toggle" />
                  <Label htmlFor="active-toggle">Active</Label>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={createRule.isPending || updateRule.isPending} data-testid="button-save-rule">
              {editing ? "Save changes" : "Create rule"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
