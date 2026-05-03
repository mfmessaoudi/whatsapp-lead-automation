import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";
import { TrendingUp, MessageSquare, Users, Zap } from "lucide-react";
import { getAuthHeaders, getWorkspaceId } from "@/lib/api";

interface Analytics {
  total_messages: number;
  inbound_messages: number;
  outbound_messages: number;
  leads_captured: number;
  leads_by_status: Record<string, number>;
  top_rules: { rule_id: string; rule_name: string; trigger_count: number }[];
  messages_by_day: { date: string; inbound: number; outbound: number }[];
  conversion_rate: number;
}

const PIE_COLORS = ["#22c55e", "#3b82f6", "#f59e0b", "#ef4444"];

export default function Analytics() {
  const workspaceId = getWorkspaceId();
  const [period, setPeriod] = useState("30d");

  const { data, isLoading } = useQuery<Analytics>({
    queryKey: ["analytics", workspaceId, period],
    queryFn: async () => {
      const res = await fetch(`/api/workspaces/${workspaceId}/analytics?period=${period}`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!workspaceId,
  });

  const leadPieData = data
    ? Object.entries(data.leads_by_status).map(([name, value]) => ({ name, value }))
    : [];

  return (
    <DashboardLayout>
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
            <p className="text-muted-foreground text-sm mt-1">Message volume, lead performance, and rule effectiveness.</p>
          </div>
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-36" data-testid="select-period">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* KPI cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total Messages", value: data?.total_messages ?? 0, icon: MessageSquare, color: "text-primary", bg: "bg-primary/10" },
            { label: "Leads Captured", value: data?.leads_captured ?? 0, icon: Users, color: "text-blue-500", bg: "bg-blue-500/10" },
            { label: "Conversion Rate", value: `${data?.conversion_rate ?? 0}%`, icon: TrendingUp, color: "text-green-500", bg: "bg-green-500/10" },
            { label: "Rules Triggered", value: data?.top_rules?.reduce((s, r) => s + r.trigger_count, 0) ?? 0, icon: Zap, color: "text-amber-500", bg: "bg-amber-500/10" },
          ].map(kpi => (
            <Card key={kpi.label}>
              <CardContent className="p-5">
                <div className={`w-9 h-9 rounded-lg ${kpi.bg} flex items-center justify-center mb-3`}>
                  <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
                </div>
                <div className={`text-2xl font-bold ${kpi.color} mb-0.5`}>
                  {isLoading ? <span className="inline-block w-12 h-6 bg-muted animate-pulse rounded" /> : kpi.value}
                </div>
                <p className="text-xs text-muted-foreground">{kpi.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Message chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Message Volume Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="h-64 bg-muted animate-pulse rounded-lg" />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={data?.messages_by_day ?? []}>
                  <defs>
                    <linearGradient id="inbound" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="outbound" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
                  <Legend />
                  <Area type="monotone" dataKey="inbound" name="Inbound" stroke="#22c55e" fill="url(#inbound)" strokeWidth={2} />
                  <Area type="monotone" dataKey="outbound" name="Outbound" stroke="#3b82f6" fill="url(#outbound)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Leads by status pie */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Leads by Status</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="h-48 bg-muted animate-pulse rounded-lg" />
              ) : leadPieData.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No lead data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={leadPieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={3} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                      {leadPieData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Top rules bar chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Top Triggered Rules</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="h-48 bg-muted animate-pulse rounded-lg" />
              ) : (data?.top_rules ?? []).length === 0 ? (
                <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No rule data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={data?.top_rules ?? []} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis type="number" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                    <YAxis type="category" dataKey="rule_name" tick={{ fontSize: 10 }} width={80} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }} />
                    <Bar dataKey="trigger_count" name="Triggers" fill="#22c55e" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Message breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Message Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-6">
              {[
                { label: "Total", value: data?.total_messages ?? 0, color: "bg-primary" },
                { label: "Inbound", value: data?.inbound_messages ?? 0, color: "bg-green-500" },
                { label: "Outbound", value: data?.outbound_messages ?? 0, color: "bg-blue-500" },
              ].map(item => (
                <div key={item.label} className="text-center">
                  <div className="text-3xl font-extrabold mb-1">{isLoading ? "—" : item.value}</div>
                  <div className="flex items-center justify-center gap-1.5">
                    <div className={`w-2 h-2 rounded-full ${item.color}`} />
                    <span className="text-xs text-muted-foreground">{item.label}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
