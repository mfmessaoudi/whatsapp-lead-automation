import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/lib/auth-context";
import { getAuthHeaders } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { MessageSquare, Users, BarChart3, CreditCard, LogOut, Building2, TrendingUp } from "lucide-react";
import { useState } from "react";

function AdminNav() {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  return (
    <aside className="w-56 bg-sidebar text-sidebar-foreground border-r border-sidebar-border flex flex-col flex-shrink-0">
      <div className="flex items-center gap-2.5 px-5 h-16 border-b border-sidebar-border">
        <div className="w-7 h-7 rounded-lg bg-amber-400 flex items-center justify-center">
          <BarChart3 className="w-3.5 h-3.5 text-amber-900" />
        </div>
        <span className="font-bold text-sm">Admin Panel</span>
        <Badge variant="secondary" className="ml-auto text-[9px] bg-amber-400/20 text-amber-400 border-0">ADMIN</Badge>
      </div>
      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {[
          { href: "/admin", label: "Overview", icon: TrendingUp },
          { href: "/admin/users", label: "Users", icon: Users },
          { href: "/admin/workspaces", label: "Workspaces", icon: Building2 },
          { href: "/admin/subscriptions", label: "Subscriptions", icon: CreditCard },
        ].map(item => {
          const active = location === item.href || (item.href !== "/admin" && location.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href}>
              <a className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${active ? "bg-sidebar-primary text-white" : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"}`}>
                <item.icon className="w-4 h-4" />
                {item.label}
              </a>
            </Link>
          );
        })}
        <div className="pt-4 mt-4 border-t border-sidebar-border">
          <Link href="/dashboard">
            <a className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors">
              <MessageSquare className="w-4 h-4" />
              Back to App
            </a>
          </Link>
        </div>
      </nav>
      <div className="px-3 py-4 border-t border-sidebar-border">
        <div className="flex items-center gap-2 px-2 py-1.5">
          <div className="w-7 h-7 rounded-full bg-amber-400/20 flex items-center justify-center text-xs font-bold text-amber-400">
            {user?.email?.[0]?.toUpperCase()}
          </div>
          <p className="text-xs text-sidebar-foreground/60 truncate flex-1">{user?.email}</p>
          <Button variant="ghost" size="icon" onClick={logout} className="w-7 h-7 text-sidebar-foreground/40 hover:text-sidebar-foreground">
            <LogOut className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </aside>
  );
}

export function AdminOverview() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const res = await fetch("/api/admin/stats", { headers: getAuthHeaders() });
      return res.json();
    },
  });

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminNav />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <h1 className="text-2xl font-bold">Platform Overview</h1>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            { label: "Total Users", value: stats?.total_users, color: "text-blue-500", bg: "bg-blue-500/10", icon: Users },
            { label: "Total Workspaces", value: stats?.total_workspaces, color: "text-primary", bg: "bg-primary/10", icon: Building2 },
            { label: "Active Subscriptions", value: stats?.active_subscriptions, color: "text-amber-500", bg: "bg-amber-500/10", icon: CreditCard },
            { label: "Messages This Month", value: stats?.total_messages_this_month?.toLocaleString(), color: "text-rose-500", bg: "bg-rose-500/10", icon: MessageSquare },
            { label: "Est. Monthly Revenue", value: `$${stats?.revenue_this_month ?? 0}`, color: "text-green-500", bg: "bg-green-500/10", icon: TrendingUp },
          ].map(card => (
            <Card key={card.label}>
              <CardContent className="p-5">
                <div className={`w-9 h-9 rounded-lg ${card.bg} flex items-center justify-center mb-3`}>
                  <card.icon className={`w-4 h-4 ${card.color}`} />
                </div>
                <div className={`text-2xl font-bold ${card.color} mb-0.5`}>
                  {isLoading ? <span className="inline-block w-12 h-5 bg-muted animate-pulse rounded" /> : (card.value ?? 0)}
                </div>
                <p className="text-xs text-muted-foreground">{card.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {stats?.plan_breakdown && (
          <Card>
            <CardHeader><CardTitle className="text-base">Plan Distribution</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(stats.plan_breakdown as Record<string, number>).map(([plan, count]) => {
                  const total = Object.values(stats.plan_breakdown as Record<string, number>).reduce((a, b) => a + b, 0);
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  return (
                    <div key={plan}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="capitalize font-medium">{plan}</span>
                        <span className="text-muted-foreground">{count} ({pct}%)</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div className="h-2 rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export function AdminUsers() {
  const [search, setSearch] = useState("");
  const { data, isLoading } = useQuery({
    queryKey: ["admin-users", search],
    queryFn: async () => {
      const params = search ? `?search=${encodeURIComponent(search)}` : "";
      const res = await fetch(`/api/admin/users${params}`, { headers: getAuthHeaders() });
      return res.json();
    },
  });

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminNav />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Users</h1>
          <span className="text-sm text-muted-foreground">{data?.total ?? 0} total</span>
        </div>
        <Input placeholder="Search by email or name..." value={search} onChange={e => setSearch(e.target.value)} className="max-w-sm" />
        {isLoading ? (
          <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-14 bg-muted animate-pulse rounded-xl" />)}</div>
        ) : (
          <div className="space-y-2">
            {(data?.users ?? []).map((user: any) => (
              <div key={user.id} className="bg-card border border-border rounded-xl p-4 flex items-center gap-4">
                <div className="w-9 h-9 rounded-full bg-blue-500/10 flex items-center justify-center text-sm font-semibold text-blue-500">
                  {user.email[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{user.full_name ?? user.email}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
                <Badge variant={user.role === "admin" ? "default" : "secondary"} className="capitalize">{user.role}</Badge>
                <span className="text-xs text-muted-foreground">{user.workspaces_count} workspaces</span>
                <span className="text-xs text-muted-foreground">{user.created_at ? new Date(user.created_at).toLocaleDateString() : ""}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminWorkspaces() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: workspaces = [], isLoading } = useQuery({
    queryKey: ["admin-workspaces"],
    queryFn: async () => {
      const res = await fetch("/api/admin/workspaces", { headers: getAuthHeaders() });
      return res.json();
    },
  });

  const updateWs = useMutation({
    mutationFn: async ({ id, plan, status }: { id: string; plan?: string; status?: string }) => {
      const res = await fetch(`/api/admin/workspaces/${id}`, {
        method: "PATCH",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ plan, status }),
      });
      return res.json();
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-workspaces"] }); toast({ title: "Workspace updated" }); },
  });

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminNav />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Workspaces</h1>
          <span className="text-sm text-muted-foreground">{workspaces.length} total</span>
        </div>
        {isLoading ? (
          <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-16 bg-muted animate-pulse rounded-xl" />)}</div>
        ) : (
          <div className="space-y-2">
            {(workspaces as any[]).map(ws => (
              <div key={ws.id} className="bg-card border border-border rounded-xl p-4 flex items-center gap-4 flex-wrap">
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary">
                  {ws.name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{ws.name}</p>
                  <p className="text-xs text-muted-foreground">{ws.owner_email}</p>
                </div>
                <span className="text-xs text-muted-foreground">{ws.messages_this_month} msgs/mo</span>
                <span className="text-xs text-muted-foreground">{ws.members_count} members</span>
                <Select value={ws.plan} onValueChange={v => updateWs.mutate({ id: ws.id, plan: v })}>
                  <SelectTrigger className="w-28 h-7 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="free">Free</SelectItem>
                    <SelectItem value="starter">Starter</SelectItem>
                    <SelectItem value="pro">Pro</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={ws.status} onValueChange={v => updateWs.mutate({ id: ws.id, status: v })}>
                  <SelectTrigger className="w-28 h-7 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminSubscriptions() {
  const { data: subs = [], isLoading } = useQuery({
    queryKey: ["admin-subscriptions"],
    queryFn: async () => {
      const res = await fetch("/api/admin/subscriptions", { headers: getAuthHeaders() });
      return res.json();
    },
  });

  const statusColor: Record<string, string> = {
    active: "bg-green-500/10 text-green-600",
    cancelled: "bg-rose-500/10 text-rose-600",
    past_due: "bg-amber-500/10 text-amber-600",
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <AdminNav />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Subscriptions</h1>
          <span className="text-sm text-muted-foreground">{(subs as any[]).length} total</span>
        </div>
        {isLoading ? (
          <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="h-14 bg-muted animate-pulse rounded-xl" />)}</div>
        ) : (
          <div className="space-y-2">
            {(subs as any[]).map(sub => (
              <div key={sub.id} className="bg-card border border-border rounded-xl p-4 flex items-center gap-4 flex-wrap">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{sub.workspace_name}</p>
                  <p className="text-xs text-muted-foreground">{sub.stripe_subscription_id ?? "No Stripe ID"}</p>
                </div>
                <Badge variant="secondary" className="capitalize">{sub.plan}</Badge>
                <Badge variant="secondary" className={`capitalize text-xs ${statusColor[sub.status] ?? ""}`}>{sub.status}</Badge>
                {sub.current_period_end && (
                  <span className="text-xs text-muted-foreground">Renews {new Date(sub.current_period_end).toLocaleDateString()}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
