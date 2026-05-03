import { useQuery, useMutation } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, CreditCard, Zap, ArrowRight, Loader2 } from "lucide-react";
import { getAuthHeaders, getWorkspaceId } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

interface Subscription {
  id: string;
  plan: string;
  status: string;
  monthly_message_limit: number;
  max_rules: number;
  max_team_members: number;
  stripe_subscription_id?: string;
  current_period_end?: string;
}

const plans = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "forever",
    features: ["50 messages/month", "3 auto-reply rules", "1 team member", "Basic lead capture"],
  },
  {
    id: "starter",
    name: "Starter",
    price: "$29",
    period: "/ month",
    features: ["1,000 messages/month", "20 auto-reply rules", "3 team members", "Lead export (CSV)", "Conversations inbox"],
    highlight: true,
  },
  {
    id: "pro",
    name: "Pro",
    price: "$79",
    period: "/ month",
    features: ["5,000 messages/month", "Unlimited rules", "Unlimited team members", "Advanced analytics", "Priority support"],
  },
];

export default function Billing() {
  const workspaceId = getWorkspaceId();
  const { toast } = useToast();

  const { data: sub, isLoading } = useQuery<Subscription>({
    queryKey: ["subscription", workspaceId],
    queryFn: async () => {
      const res = await fetch(`/api/workspaces/${workspaceId}/subscription`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!workspaceId,
  });

  const checkout = useMutation({
    mutationFn: async (plan: string) => {
      const res = await fetch(`/api/workspaces/${workspaceId}/subscription/checkout`, {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ plan, success_url: `${window.location.origin}/dashboard/billing?success=true`, cancel_url: `${window.location.origin}/dashboard/billing` }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: (data) => {
      if (data.url) window.location.href = data.url;
      else toast({ title: "Demo mode: Stripe not configured" });
    },
    onError: () => toast({ title: "Failed to create checkout session", variant: "destructive" }),
  });

  const currentPlan = sub?.plan ?? "free";

  return (
    <DashboardLayout>
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Billing & Plans</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage your subscription and usage limits.</p>
        </div>

        {/* Current plan */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start justify-between flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="font-semibold text-lg">Current plan</h2>
                  <Badge variant="secondary" className="capitalize text-primary bg-primary/10">{currentPlan}</Badge>
                  {sub?.status && <Badge variant={sub.status === "active" ? "secondary" : "destructive"} className={sub.status === "active" ? "bg-green-500/10 text-green-600" : ""}>{sub.status}</Badge>}
                </div>
                <p className="text-sm text-muted-foreground">
                  {sub?.monthly_message_limit?.toLocaleString()} messages/month ·{" "}
                  {sub?.max_rules === 999 ? "Unlimited" : sub?.max_rules} rules ·{" "}
                  {sub?.max_team_members === 999 ? "Unlimited" : sub?.max_team_members} team member{(sub?.max_team_members ?? 1) !== 1 ? "s" : ""}
                </p>
                {sub?.current_period_end && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Renews on {new Date(sub.current_period_end).toLocaleDateString()}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  {sub?.stripe_subscription_id ? "Managed via Stripe" : "Free plan — no card required"}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Plans */}
        <div>
          <h2 className="font-semibold mb-4">Available Plans</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map(plan => {
              const isCurrent = currentPlan === plan.id;
              return (
                <div key={plan.id} className={`relative bg-card rounded-xl border p-6 ${plan.highlight ? "border-primary ring-1 ring-primary/20" : "border-border"}`}>
                  {plan.highlight && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <Badge className="bg-primary text-white text-xs px-3">Most Popular</Badge>
                    </div>
                  )}
                  {isCurrent && (
                    <div className="absolute top-3 right-3">
                      <Badge variant="secondary" className="text-[10px] bg-green-500/10 text-green-600">Current</Badge>
                    </div>
                  )}
                  <div className="mb-5">
                    <h3 className="font-bold text-lg mb-1">{plan.name}</h3>
                    <div className="flex items-end gap-1">
                      <span className="text-3xl font-extrabold">{plan.price}</span>
                      <span className="text-muted-foreground text-sm mb-0.5">{plan.period}</span>
                    </div>
                  </div>
                  <ul className="space-y-2.5 mb-6">
                    {plan.features.map(f => (
                      <li key={f} className="flex items-start gap-2 text-sm">
                        <Check className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  {plan.id !== "free" && !isCurrent ? (
                    <Button
                      className="w-full"
                      variant={plan.highlight ? "default" : "outline"}
                      onClick={() => checkout.mutate(plan.id)}
                      disabled={checkout.isPending}
                      data-testid={`button-upgrade-${plan.id}`}
                    >
                      {checkout.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Zap className="w-4 h-4 mr-2" />}
                      Upgrade to {plan.name}
                    </Button>
                  ) : isCurrent ? (
                    <Button className="w-full" variant="outline" disabled>Current plan</Button>
                  ) : (
                    <Button className="w-full" variant="outline" disabled>Free forever</Button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                <Zap className="w-4 h-4 text-amber-500" />
              </div>
              <div>
                <h3 className="font-semibold text-sm mb-1">Stripe Integration</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  To enable real payments, set your <code className="font-mono bg-muted px-1 rounded">STRIPE_SECRET_KEY</code>, <code className="font-mono bg-muted px-1 rounded">STRIPE_WEBHOOK_SECRET</code>, <code className="font-mono bg-muted px-1 rounded">STRIPE_PRICE_STARTER</code>, and <code className="font-mono bg-muted px-1 rounded">STRIPE_PRICE_PRO</code> environment variables in your Replit Secrets.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
