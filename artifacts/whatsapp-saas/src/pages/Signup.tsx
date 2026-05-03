import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { MessageSquare, ArrowLeft } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

const schema = z.object({
  full_name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Valid email required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export default function Signup() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const [error, setError] = useState<string | null>(null);

  const form = useForm({ resolver: zodResolver(schema), defaultValues: { full_name: "", email: "", password: "" } });

  async function onSubmit(values: z.infer<typeof schema>) {
    setError(null);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Signup failed"); return; }
      login(data.user, data.token);
      setLocation("/create-workspace");
    } catch { setError("Connection error. Please try again."); }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sidebar via-sidebar to-sidebar/90 flex flex-col">
      <div className="p-6">
        <Link href="/" className="inline-flex items-center gap-2 text-white/70 hover:text-white transition-colors text-sm">
          <ArrowLeft className="w-4 h-4" />
          Back to home
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-2xl text-white">WhatFlow</span>
            </div>
            <h1 className="text-2xl font-bold text-white mb-1">Create your account</h1>
            <p className="text-white/50 text-sm">Start automating WhatsApp in minutes</p>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-8 backdrop-blur">
            {error && (
              <div className="mb-4 p-3 bg-destructive/20 border border-destructive/30 rounded-lg text-destructive-foreground text-sm">
                {error}
              </div>
            )}
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="full_name" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/70">Full name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Alex Johnson" className="bg-white/10 border-white/20 text-white placeholder:text-white/30" data-testid="input-full-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/70">Work email</FormLabel>
                    <FormControl>
                      <Input {...field} type="email" placeholder="you@company.com" className="bg-white/10 border-white/20 text-white placeholder:text-white/30" data-testid="input-email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="password" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/70">Password</FormLabel>
                    <FormControl>
                      <Input {...field} type="password" placeholder="••••••••" className="bg-white/10 border-white/20 text-white placeholder:text-white/30" data-testid="input-password" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <Button type="submit" className="w-full mt-2" disabled={form.formState.isSubmitting} data-testid="button-submit">
                  {form.formState.isSubmitting ? "Creating account..." : "Create free account"}
                </Button>
              </form>
            </Form>
            <p className="text-center text-sm text-white/40 mt-6">
              Already have an account?{" "}
              <Link href="/login" className="text-primary hover:text-primary/80 font-medium">Sign in</Link>
            </p>
            <p className="text-center text-xs text-white/30 mt-3">
              By signing up you agree to our Terms of Service and Privacy Policy.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
