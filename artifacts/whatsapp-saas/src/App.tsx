import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/lib/auth-context";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import NotFound from "@/pages/not-found";

// Pages
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Signup from "@/pages/Signup";
import CreateWorkspace from "@/pages/CreateWorkspace";
import Overview from "@/pages/dashboard/Overview";
import Conversations from "@/pages/dashboard/Conversations";
import Leads from "@/pages/dashboard/Leads";
import Rules from "@/pages/dashboard/Rules";
import Analytics from "@/pages/dashboard/Analytics";
import Settings from "@/pages/dashboard/Settings";
import Billing from "@/pages/dashboard/Billing";
import { AdminOverview, AdminUsers, AdminWorkspaces, AdminSubscriptions } from "@/pages/admin/AdminPanel";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/login" component={Login} />
      <Route path="/signup" component={Signup} />
      <Route path="/create-workspace">
        <ProtectedRoute><CreateWorkspace /></ProtectedRoute>
      </Route>

      {/* Dashboard */}
      <Route path="/dashboard">
        <ProtectedRoute><Overview /></ProtectedRoute>
      </Route>
      <Route path="/dashboard/conversations">
        <ProtectedRoute><Conversations /></ProtectedRoute>
      </Route>
      <Route path="/dashboard/conversations/:id">
        <ProtectedRoute><Conversations /></ProtectedRoute>
      </Route>
      <Route path="/dashboard/leads">
        <ProtectedRoute><Leads /></ProtectedRoute>
      </Route>
      <Route path="/dashboard/rules">
        <ProtectedRoute><Rules /></ProtectedRoute>
      </Route>
      <Route path="/dashboard/analytics">
        <ProtectedRoute><Analytics /></ProtectedRoute>
      </Route>
      <Route path="/dashboard/settings">
        <ProtectedRoute><Settings /></ProtectedRoute>
      </Route>
      <Route path="/dashboard/billing">
        <ProtectedRoute><Billing /></ProtectedRoute>
      </Route>

      {/* Admin */}
      <Route path="/admin">
        <ProtectedRoute adminOnly><AdminOverview /></ProtectedRoute>
      </Route>
      <Route path="/admin/users">
        <ProtectedRoute adminOnly><AdminUsers /></ProtectedRoute>
      </Route>
      <Route path="/admin/workspaces">
        <ProtectedRoute adminOnly><AdminWorkspaces /></ProtectedRoute>
      </Route>
      <Route path="/admin/subscriptions">
        <ProtectedRoute adminOnly><AdminSubscriptions /></ProtectedRoute>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
