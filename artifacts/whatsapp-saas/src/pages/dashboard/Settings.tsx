import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings as SettingsIcon, Phone, Key, Link2, Users, Check, Copy, ExternalLink, Loader2 } from "lucide-react";
import { getAuthHeaders, getWorkspaceId } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function Settings() {
  const workspaceId = getWorkspaceId();
  const qc = useQueryClient();
  const { toast } = useToast();

  // Workspace settings
  const { data: workspace } = useQuery({
    queryKey: ["workspace", workspaceId],
    queryFn: async () => {
      const res = await fetch(`/api/workspaces/${workspaceId}`, { headers: getAuthHeaders() });
      return res.json();
    },
    enabled: !!workspaceId,
  });

  // WhatsApp settings
  const { data: waSettings } = useQuery({
    queryKey: ["wa-settings", workspaceId],
    queryFn: async () => {
      const res = await fetch(`/api/workspaces/${workspaceId}/whatsapp-settings`, { headers: getAuthHeaders() });
      if (res.status === 404) return null;
      return res.json();
    },
    enabled: !!workspaceId,
  });

  // Team members
  const { data: team = [] } = useQuery({
    queryKey: ["team", workspaceId],
    queryFn: async () => {
      const res = await fetch(`/api/workspaces/${workspaceId}/team`, { headers: getAuthHeaders() });
      return res.json();
    },
    enabled: !!workspaceId,
  });

  // WhatsApp form
  const [waForm, setWaForm] = useState({
    provider: "meta",
    phone_number_id: "",
    phone_number: "",
    access_token: "",
    webhook_verify_token: "",
    default_reply: "",
  });

  useEffect(() => {
    if (waSettings) {
      setWaForm({
        provider: waSettings.provider ?? "meta",
        phone_number_id: waSettings.phone_number_id ?? "",
        phone_number: waSettings.phone_number ?? "",
        access_token: "",
        webhook_verify_token: waSettings.webhook_verify_token ?? "",
        default_reply: waSettings.default_reply ?? "",
      });
    }
  }, [waSettings]);

  const saveWaSettings = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/workspaces/${workspaceId}/whatsapp-settings`, {
        method: "PUT",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify(waForm),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["wa-settings", workspaceId] }); toast({ title: "WhatsApp settings saved" }); },
    onError: () => toast({ title: "Failed to save settings", variant: "destructive" }),
  });

  // Workspace name form
  const [wsName, setWsName] = useState("");
  useEffect(() => { if (workspace) setWsName(workspace.name ?? ""); }, [workspace]);

  const saveWorkspace = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/workspaces/${workspaceId}`, {
        method: "PATCH",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ name: wsName }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["workspace", workspaceId] }); toast({ title: "Workspace updated" }); },
    onError: () => toast({ title: "Failed to update workspace", variant: "destructive" }),
  });

  // Invite team
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("agent");
  const inviteMember = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/workspaces/${workspaceId}/team`, {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["team", workspaceId] }); setInviteEmail(""); toast({ title: "Member invited" }); },
    onError: () => toast({ title: "Failed to invite member", variant: "destructive" }),
  });

  const removeMember = useMutation({
    mutationFn: async (id: string) => {
      await fetch(`/api/workspaces/${workspaceId}/team/${id}`, { method: "DELETE", headers: getAuthHeaders() });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["team", workspaceId] }); toast({ title: "Member removed" }); },
  });

  function copyWebhookUrl() {
    const url = `${window.location.origin}/api/whatsapp/webhook`;
    navigator.clipboard.writeText(url);
    toast({ title: "Copied to clipboard!" });
  }

  const webhookUrl = `${window.location.origin}/api/whatsapp/webhook`;

  return (
    <DashboardLayout>
      <div className="p-6 max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage your workspace, WhatsApp connection, and team.</p>
        </div>

        <Tabs defaultValue="whatsapp">
          <TabsList>
            <TabsTrigger value="whatsapp"><Phone className="w-3.5 h-3.5 mr-1.5" />WhatsApp</TabsTrigger>
            <TabsTrigger value="workspace"><SettingsIcon className="w-3.5 h-3.5 mr-1.5" />Workspace</TabsTrigger>
            <TabsTrigger value="team"><Users className="w-3.5 h-3.5 mr-1.5" />Team</TabsTrigger>
          </TabsList>

          {/* WhatsApp */}
          <TabsContent value="whatsapp" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">WhatsApp Integration</CardTitle>
                <CardDescription>Connect your WhatsApp Business account to start automating.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Provider</Label>
                  <Select value={waForm.provider} onValueChange={v => setWaForm(f => ({ ...f, provider: v }))}>
                    <SelectTrigger className="mt-1.5" data-testid="select-provider">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="meta">Meta Cloud API (Recommended)</SelectItem>
                      <SelectItem value="twilio">Twilio</SelectItem>
                      <SelectItem value="360dialog">360dialog</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Phone Number ID</Label>
                    <Input value={waForm.phone_number_id} onChange={e => setWaForm(f => ({ ...f, phone_number_id: e.target.value }))} placeholder="1234567890" className="mt-1.5 font-mono" data-testid="input-phone-number-id" />
                  </div>
                  <div>
                    <Label>WhatsApp Number</Label>
                    <Input value={waForm.phone_number} onChange={e => setWaForm(f => ({ ...f, phone_number: e.target.value }))} placeholder="+1 555 0100" className="mt-1.5" data-testid="input-phone-number" />
                  </div>
                </div>
                <div>
                  <Label>Access Token {waSettings?.has_access_token && <Badge variant="secondary" className="ml-1 text-[10px] text-green-600 bg-green-500/10"><Check className="w-2.5 h-2.5 mr-0.5" />Saved</Badge>}</Label>
                  <Input value={waForm.access_token} onChange={e => setWaForm(f => ({ ...f, access_token: e.target.value }))} type="password" placeholder={waSettings?.has_access_token ? "••••• (leave blank to keep existing)" : "EAAGm..."} className="mt-1.5 font-mono" data-testid="input-access-token" />
                </div>
                <div>
                  <Label>Webhook Verify Token</Label>
                  <Input value={waForm.webhook_verify_token} onChange={e => setWaForm(f => ({ ...f, webhook_verify_token: e.target.value }))} placeholder="my-secret-verify-token" className="mt-1.5 font-mono" data-testid="input-verify-token" />
                </div>
                <div>
                  <Label>Default Auto-Reply</Label>
                  <Textarea value={waForm.default_reply} onChange={e => setWaForm(f => ({ ...f, default_reply: e.target.value }))} placeholder="Thanks for contacting us! We'll respond shortly." className="mt-1.5 resize-none" rows={3} data-testid="textarea-default-reply" />
                  <p className="text-xs text-muted-foreground mt-1">Sent when no rule matches. Leave blank to send no reply.</p>
                </div>
                <Button onClick={() => saveWaSettings.mutate()} disabled={saveWaSettings.isPending} data-testid="button-save-whatsapp">
                  {saveWaSettings.isPending && <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />}
                  Save WhatsApp settings
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Link2 className="w-4 h-4" />
                  Webhook Configuration
                </CardTitle>
                <CardDescription>Add this URL to your WhatsApp Business API provider dashboard.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Webhook URL</Label>
                  <div className="flex gap-2 mt-1.5">
                    <Input value={webhookUrl} readOnly className="font-mono text-xs" />
                    <Button variant="outline" size="icon" onClick={copyWebhookUrl}><Copy className="w-4 h-4" /></Button>
                  </div>
                </div>
                <div className="p-4 bg-muted/50 rounded-xl space-y-2 text-sm">
                  <p className="font-semibold text-sm">Setup steps for Meta:</p>
                  <ol className="list-decimal list-inside space-y-1 text-muted-foreground text-xs">
                    <li>Go to Meta for Developers → your App → WhatsApp → Configuration</li>
                    <li>Paste the Webhook URL above into the "Callback URL" field</li>
                    <li>Enter your Verify Token into the "Verify token" field</li>
                    <li>Click "Verify and save", then subscribe to the "messages" webhook</li>
                  </ol>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Workspace */}
          <TabsContent value="workspace" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Workspace Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Workspace name</Label>
                  <Input value={wsName} onChange={e => setWsName(e.target.value)} className="mt-1.5" data-testid="input-workspace-name" />
                </div>
                <Button onClick={() => saveWorkspace.mutate()} disabled={saveWorkspace.isPending} data-testid="button-save-workspace">
                  {saveWorkspace.isPending && <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />}
                  Save changes
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Team */}
          <TabsContent value="team" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Invite team member</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex gap-3">
                  <Input value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="colleague@company.com" type="email" data-testid="input-invite-email" />
                  <Select value={inviteRole} onValueChange={setInviteRole}>
                    <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="agent">Agent</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button onClick={() => inviteMember.mutate()} disabled={!inviteEmail || inviteMember.isPending} data-testid="button-invite">
                    Invite
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Team members ({team.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {team.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No team members yet.</p>
                ) : (
                  <div className="space-y-2">
                    {team.map((member: any) => (
                      <div key={member.id} className="flex items-center gap-3 p-2.5 rounded-lg border border-border">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary">
                          {(member.full_name ?? member.email)?.[0]?.toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{member.full_name ?? member.email}</p>
                          <p className="text-xs text-muted-foreground truncate">{member.email}</p>
                        </div>
                        <Badge variant="secondary" className="capitalize text-xs">{member.role}</Badge>
                        {member.role !== "owner" && (
                          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive text-xs h-7" onClick={() => { if (confirm("Remove member?")) removeMember.mutate(member.id); }}>
                            Remove
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
