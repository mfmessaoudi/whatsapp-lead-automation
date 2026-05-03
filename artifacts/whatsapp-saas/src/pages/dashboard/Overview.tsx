import { useQuery } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MessageSquare, Users, Zap, TrendingUp, ArrowRight, AlertCircle } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { getAuthHeaders, getWorkspaceId } from "@/lib/api";
import { Link } from "wouter";

interface Stats {
  messages_used: number;
  messages_remaining: number;
  messages_limit: number;
  leads_captured: number;
  active_rules: number;
  open_conversations: number;
  plan: string;
  recent_conversations: any[];
  recent_leads: any[];
}

export default function Overview() {
  const { user } = useAuth();
  const workspaceId = getWorkspaceId();

  const { data: stats, isLoading } = useQuery<Stats>({
    queryKey: ["workspace-stats", workspaceId],
    queryFn: async () => {
      const res = await fetch(`/api/workspaces/${workspaceId}/stats`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!workspaceId,
  });

  const usagePercent = stats ? Math.round((stats.messages_used / stats.messages_limit) * 100) : 0;

  const cards = [
    { label: "Messages Used", value: stats?.messages_used ?? 0, sub: `of ${stats?.messages_limit ?? 50} this month`, icon: MessageSquare, color: "text-primary", bg: "bg-primary/10" },
    { label: "Leads Captured", value: stats?.leads_captured ?? 0, sub: "total leads", icon: Users, color: "text-blue-500", bg: "bg-blue-500/10" },
    { label: "Active Rules", value: stats?.active_rules ?? 0, sub: "auto-reply rules", icon: Zap, color: "text-amber-500", bg: "bg-amber-500/10" },
    { label: "Open Conversations", value: stats?.open_conversations ?? 0, sub: "awaiting response", icon: TrendingUp, color: "text-rose-500", bg: "bg-rose-500/10" },
  ];

  return (
    <DashboardLayout>
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome back, {user?.full_name?.split(" ")[0] ?? "there"} 👋</h1>
          <p className="text-muted-foreground text-sm mt-1">Here's what's happening with your WhatsApp automation.</p>
        </div>

        {/* Usage alert */}
        {usagePercent >= 80 && (
          <div className="flex items-center gap-3 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-700 dark:text-amber-400 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>You've used <strong>{usagePercent}%</strong> of your monthly message quota. Consider upgrading your plan.</span>
            <Link href="/dashboard/billing">
              <Button size="sm" variant="outline" className="ml-auto border-amber-500/30 text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 shrink-0">
                Upgrade
              </Button>
            </Link>
          </div>
        )}

        {/* Stats cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map(card => (
            <Card key={card.label} className="border border-border">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className={`w-9 h-9 rounded-lg ${card.bg} flex items-center justify-center`}>
                    <card.icon className={`w-4 h-4 ${card.color}`} />
                  </div>
                </div>
                <div className={`text-2xl font-bold ${card.color} mb-0.5`}>
                  {isLoading ? <span className="inline-block w-12 h-6 bg-muted animate-pulse rounded" /> : card.value}
                </div>
                <p className="text-xs text-muted-foreground">{card.label}</p>
                <p className="text-xs text-muted-foreground/60 mt-0.5">{card.sub}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Message usage bar */}
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="font-semibold text-sm">Message Usage</p>
                <p className="text-xs text-muted-foreground">
                  {stats?.messages_used ?? 0} of {stats?.messages_limit ?? 50} messages used this month
                </p>
              </div>
              <Badge variant="secondary" className="capitalize">{stats?.plan ?? "free"} Plan</Badge>
            </div>
            <div className="w-full bg-muted rounded-full h-2.5">
              <div
                className={`h-2.5 rounded-full transition-all duration-500 ${usagePercent >= 90 ? "bg-rose-500" : usagePercent >= 70 ? "bg-amber-500" : "bg-primary"}`}
                style={{ width: `${Math.min(usagePercent, 100)}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2">{stats?.messages_remaining ?? 0} messages remaining</p>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent conversations */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Recent Conversations</CardTitle>
                <Link href="/dashboard/conversations">
                  <Button variant="ghost" size="sm" className="text-primary h-7 px-2 text-xs gap-1">
                    View all <ArrowRight className="w-3 h-3" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {isLoading ? (
                <div className="space-y-3">{[...Array(3)].map((_, i) => (
                  <div key={i} className="h-12 bg-muted animate-pulse rounded-lg" />
                ))}</div>
              ) : stats?.recent_conversations?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  No conversations yet
                </div>
              ) : (
                <div className="space-y-1">
                  {stats?.recent_conversations?.map((conv: any) => (
                    <Link key={conv.id} href={`/dashboard/conversations/${conv.id}`}>
                      <a className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/60 transition-colors">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary flex-shrink-0">
                          {conv.customer_phone?.[1] ?? "?"}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{conv.customer_phone}</p>
                          <p className="text-xs text-muted-foreground truncate">{conv.last_message}</p>
                        </div>
                        <Badge variant={conv.status === "open" ? "default" : "secondary"} className="text-[10px] shrink-0">
                          {conv.status}
                        </Badge>
                      </a>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent leads */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Recent Leads</CardTitle>
                <Link href="/dashboard/leads">
                  <Button variant="ghost" size="sm" className="text-primary h-7 px-2 text-xs gap-1">
                    View all <ArrowRight className="w-3 h-3" />
                  </Button>
                </Link>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              {isLoading ? (
                <div className="space-y-3">{[...Array(3)].map((_, i) => (
                  <div key={i} className="h-12 bg-muted animate-pulse rounded-lg" />
                ))}</div>
              ) : stats?.recent_leads?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  <Users className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  No leads yet
                </div>
              ) : (
                <div className="space-y-1">
                  {stats?.recent_leads?.map((lead: any) => (
                    <div key={lead.id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/60 transition-colors">
                      <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center text-xs font-semibold text-blue-500 flex-shrink-0">
                        {(lead.name ?? lead.phone)?.[0]?.toUpperCase() ?? "?"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{lead.name ?? lead.phone}</p>
                        <p className="text-xs text-muted-foreground truncate">{lead.first_message}</p>
                      </div>
                      <Badge
                        variant="secondary"
                        className={`text-[10px] shrink-0 ${
                          lead.status === "converted" ? "bg-green-500/10 text-green-600" :
                          lead.status === "contacted" ? "bg-blue-500/10 text-blue-600" :
                          lead.status === "lost" ? "bg-rose-500/10 text-rose-600" :
                          "bg-amber-500/10 text-amber-600"
                        }`}
                      >
                        {lead.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick actions */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "Create Rule", href: "/dashboard/rules", icon: Zap },
                { label: "View Leads", href: "/dashboard/leads", icon: Users },
                { label: "Conversations", href: "/dashboard/conversations", icon: MessageSquare },
                { label: "WhatsApp Setup", href: "/dashboard/settings", icon: TrendingUp },
              ].map(action => (
                <Link key={action.label} href={action.href}>
                  <a className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:border-primary/30 hover:bg-primary/5 transition-colors text-center">
                    <action.icon className="w-5 h-5 text-primary" />
                    <span className="text-xs font-medium">{action.label}</span>
                  </a>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
