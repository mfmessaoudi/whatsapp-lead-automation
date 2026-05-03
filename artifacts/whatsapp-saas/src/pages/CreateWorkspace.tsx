import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Building2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

const schema = z.object({
  name: z.string().min(2, "Workspace name must be at least 2 characters"),
  billing_email: z.string().email("Valid email required").optional().or(z.literal("")),
  timezone: z.string().optional(),
});

const timezones = [
  "UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles",
  "Europe/London", "Europe/Paris", "Europe/Berlin", "Asia/Tokyo", "Asia/Singapore",
  "Asia/Dubai", "Australia/Sydney",
];

export default function CreateWorkspace() {
  const [, setLocation] = useLocation();
  const { token, setWorkspaceId } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: "", billing_email: "", timezone: "UTC" },
  });

  async function onSubmit(values: z.infer<typeof schema>) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: values.name, billing_email: values.billing_email || undefined, timezone: values.timezone }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Failed to create workspace"); return; }
      setWorkspaceId(data.id);
      setLocation("/dashboard");
    } catch { setError("Connection error. Please try again."); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sidebar via-sidebar to-sidebar/90 flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex w-14 h-14 rounded-2xl bg-primary/20 border border-primary/30 items-center justify-center mb-4">
            <Building2 className="w-7 h-7 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-1">Create your workspace</h1>
          <p className="text-white/50 text-sm">This is where your team manages WhatsApp automation</p>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-8 backdrop-blur">
          {error && (
            <div className="mb-4 p-3 bg-destructive/20 border border-destructive/30 rounded-lg text-destructive-foreground text-sm">{error}</div>
          )}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white/70">Company / Workspace name</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Acme Corp" className="bg-white/10 border-white/20 text-white placeholder:text-white/30" data-testid="input-workspace-name" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="billing_email" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white/70">Billing email <span className="text-white/30">(optional)</span></FormLabel>
                  <FormControl>
                    <Input {...field} type="email" placeholder="billing@company.com" className="bg-white/10 border-white/20 text-white placeholder:text-white/30" data-testid="input-billing-email" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="timezone" render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white/70">Timezone</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger className="bg-white/10 border-white/20 text-white" data-testid="select-timezone">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {timezones.map(tz => (
                        <SelectItem key={tz} value={tz}>{tz}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <Button type="submit" className="w-full mt-2" disabled={loading} data-testid="button-create-workspace">
                {loading ? "Creating..." : "Create workspace"}
              </Button>
            </form>
          </Form>
        </div>
      </div>
    </div>
  );
}
