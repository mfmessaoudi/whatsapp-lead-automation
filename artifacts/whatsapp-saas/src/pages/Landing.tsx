import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, Zap, Shield, BarChart3, Users, Globe, Check, ArrowRight, ChevronRight } from "lucide-react";

const features = [
  { icon: Zap, title: "Smart Auto-Replies", desc: "Create keyword-triggered rules that instantly respond to customer messages — 24/7, without lifting a finger." },
  { icon: Users, title: "Lead Capture", desc: "Every incoming WhatsApp message automatically becomes a tracked lead with full conversation history." },
  { icon: MessageSquare, title: "Unified Inbox", desc: "Manage all WhatsApp conversations in one place. Reply, close, and assign conversations to your team." },
  { icon: BarChart3, title: "Analytics & Insights", desc: "Track message volume, response rates, lead conversions, and rule performance over time." },
  { icon: Shield, title: "Secure & Compliant", desc: "Your tokens are encrypted, row-level data isolation, and we never store card details." },
  { icon: Globe, title: "Multi-Provider", desc: "Connect via Meta Cloud API, Twilio, or 360dialog. Switch providers without losing your history." },
];

const plans = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    highlight: false,
    features: ["50 messages/month", "3 auto-reply rules", "1 workspace", "Basic lead capture", "WhatsApp webhook"],
  },
  {
    name: "Starter",
    price: "$29",
    period: "per month",
    highlight: true,
    features: ["1,000 messages/month", "20 auto-reply rules", "Conversations inbox", "Lead export (CSV)", "Team member (3 seats)", "Priority email support"],
  },
  {
    name: "Pro",
    price: "$79",
    period: "per month",
    highlight: false,
    features: ["5,000 messages/month", "Unlimited rules", "Unlimited team members", "Advanced analytics", "Multiple workspaces", "Priority support"],
  },
];

const stats = [
  { value: "12,000+", label: "Messages automated daily" },
  { value: "98.7%", label: "Uptime reliability" },
  { value: "3 min", label: "Average setup time" },
  { value: "40%", label: "Avg. lead conversion lift" },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur border-b border-border">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <MessageSquare className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-lg">WhatFlow</span>
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm" data-testid="link-login">Login</Button>
            </Link>
            <Link href="/signup">
              <Button size="sm" data-testid="link-signup">Start Free</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-24 pb-20 px-6 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent pointer-events-none" />
        <div className="absolute top-20 right-20 w-72 h-72 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-4xl mx-auto text-center relative">
          <Badge variant="secondary" className="mb-6 text-primary border-primary/20 bg-primary/10 font-medium">
            WhatsApp Business Automation
          </Badge>
          <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.08] mb-6">
            Turn every WhatsApp message<br />
            <span className="text-primary">into a business opportunity</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto leading-relaxed">
            WhatFlow automates your WhatsApp Business responses, captures leads from every conversation, and gives your team one inbox to rule them all.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/signup">
              <Button size="lg" className="text-base px-8" data-testid="button-hero-signup">
                Start for free — no card needed
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <a href="#pricing">
              <Button size="lg" variant="outline" className="text-base px-8">
                View pricing
              </Button>
            </a>
          </div>
          <p className="mt-5 text-sm text-muted-foreground">Free plan includes 50 messages/month forever</p>
        </div>

        {/* Hero visual */}
        <div className="max-w-5xl mx-auto mt-20 relative">
          <div className="bg-card border border-border rounded-2xl shadow-xl p-6 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-emerald-400 to-primary" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              {[
                { label: "Messages This Month", value: "847", sub: "of 1,000 used", color: "text-primary" },
                { label: "Leads Captured", value: "124", sub: "+18 this week", color: "text-blue-500" },
                { label: "Active Rules", value: "12", sub: "auto-replies on", color: "text-amber-500" },
                { label: "Open Conversations", value: "31", sub: "needs attention", color: "text-rose-500" },
              ].map(card => (
                <div key={card.label} className="bg-muted/50 rounded-xl p-4">
                  <p className="text-xs text-muted-foreground mb-1">{card.label}</p>
                  <p className={`text-2xl font-bold ${card.color}`}>{card.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{card.sub}</p>
                </div>
              ))}
            </div>
            <div className="space-y-2">
              {[
                { phone: "+1 (555) 012-3456", msg: "What are your prices?", time: "2m ago", auto: true },
                { phone: "+44 7700 900123", msg: "Do you ship internationally?", time: "8m ago", auto: true },
                { phone: "+61 400 000 123", msg: "I need help with my order", time: "15m ago", auto: false },
              ].map((conv, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/40 transition-colors">
                  <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary flex-shrink-0">
                    {conv.phone[1]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{conv.phone}</p>
                      {conv.auto && <Badge variant="secondary" className="text-[10px] py-0 text-primary bg-primary/10">Auto-replied</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{conv.msg}</p>
                  </div>
                  <p className="text-xs text-muted-foreground flex-shrink-0">{conv.time}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 border-y border-border bg-muted/30">
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map(s => (
            <div key={s.value} className="text-center">
              <div className="text-3xl font-extrabold text-primary mb-1">{s.value}</div>
              <div className="text-sm text-muted-foreground">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="mb-4 text-primary bg-primary/10 border-primary/20">Features</Badge>
            <h2 className="text-4xl font-extrabold tracking-tight mb-4">Everything your business needs</h2>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto">Built for teams that take WhatsApp seriously — from solo founders to growing support teams.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(f => (
              <div key={f.title} className="bg-card border border-border rounded-xl p-6 hover:shadow-md transition-shadow">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <f.icon className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-base mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 px-6 bg-muted/30 border-y border-border">
        <div className="max-w-4xl mx-auto text-center">
          <Badge variant="secondary" className="mb-4 text-primary bg-primary/10 border-primary/20">How it works</Badge>
          <h2 className="text-4xl font-extrabold tracking-tight mb-16">Up and running in minutes</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { step: "01", title: "Connect your WhatsApp", desc: "Link your WhatsApp Business account via Meta, Twilio, or 360dialog. Paste your credentials and you're live." },
              { step: "02", title: "Create auto-reply rules", desc: "Set keyword triggers and responses. When a customer says 'price', they instantly get your pricing info." },
              { step: "03", title: "Watch leads flow in", desc: "Every inbound message becomes a tracked lead. Monitor conversations, follow up, and close deals." },
            ].map(step => (
              <div key={step.step} className="relative">
                <div className="text-5xl font-black text-primary/10 mb-4">{step.step}</div>
                <h3 className="font-bold text-lg mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <Badge variant="secondary" className="mb-4 text-primary bg-primary/10 border-primary/20">Pricing</Badge>
            <h2 className="text-4xl font-extrabold tracking-tight mb-4">Simple, transparent pricing</h2>
            <p className="text-lg text-muted-foreground">Start free. Scale when you're ready. No hidden fees.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
            {plans.map(plan => (
              <div key={plan.name} className={`relative bg-card rounded-2xl border p-8 ${plan.highlight ? "border-primary shadow-lg shadow-primary/10 ring-1 ring-primary/20" : "border-border"}`}>
                {plan.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-primary text-white px-4 text-xs font-semibold">Most Popular</Badge>
                  </div>
                )}
                <div className="mb-6">
                  <h3 className="font-bold text-xl mb-1">{plan.name}</h3>
                  <div className="flex items-end gap-1 mb-1">
                    <span className="text-4xl font-extrabold">{plan.price}</span>
                    <span className="text-muted-foreground text-sm mb-1">/{plan.period}</span>
                  </div>
                </div>
                <ul className="space-y-3 mb-8">
                  {plan.features.map(f => (
                    <li key={f} className="flex items-start gap-2.5 text-sm">
                      <Check className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/signup">
                  <Button
                    className="w-full"
                    variant={plan.highlight ? "default" : "outline"}
                    data-testid={`button-plan-${plan.name.toLowerCase()}`}
                  >
                    Get started
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6 bg-primary text-white">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-4xl font-extrabold mb-4">Ready to automate your WhatsApp?</h2>
          <p className="text-lg text-white/70 mb-8">Join hundreds of businesses using WhatFlow to never miss a customer message again.</p>
          <Link href="/signup">
            <Button size="lg" variant="secondary" className="text-primary font-bold text-base px-10" data-testid="button-cta-signup">
              Start for free today
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-border">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-primary" />
            <span className="font-semibold">WhatFlow</span>
          </div>
          <p>© {new Date().getFullYear()} WhatFlow. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
