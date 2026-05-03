# WhatFlow — WhatsApp Business Automation SaaS

## Overview
Full-stack production-ready SaaS for automating WhatsApp Business replies, capturing leads, and managing conversations. Built on a pnpm monorepo with React+Vite frontend and Express API backend.

## Tech Stack
- **Frontend**: React 18 + Vite, Wouter routing, TanStack Query, shadcn/ui, Recharts, Tailwind CSS v4
- **Backend**: Express 5, Drizzle ORM, pino logging
- **Database**: Replit built-in PostgreSQL
- **Auth**: JWT (jsonwebtoken + bcryptjs), stored in localStorage
- **Payments**: Stripe (optional — set env vars to enable)
- **WhatsApp**: Meta Cloud API / Twilio / 360dialog (mock mode if no token)

## Project Structure
```
artifacts/
  api-server/          # Express API (port 8080, serves /api)
    src/
      app.ts           # Express app with CORS, JSON, raw body for Stripe
      routes/          # auth, workspaces, whatsapp, rules, conversations, leads, subscriptions, team, analytics, admin
      lib/             # auth.ts (JWT middleware), plans.ts, whatsapp.ts, logger.ts
  whatsapp-saas/       # React+Vite frontend (port 20772, serves /)
    src/
      App.tsx          # Router with all routes
      pages/           # Landing, Login, Signup, CreateWorkspace, dashboard/*, admin/*
      components/      # DashboardLayout, ProtectedRoute, shadcn/ui
      lib/             # auth-context.tsx, api.ts, utils.ts
lib/
  api-spec/            # OpenAPI spec (openapi.yaml) — source of truth
  api-zod/             # Generated Zod schemas from OpenAPI
  api-client-react/    # Generated TanStack Query hooks
  db/                  # Drizzle schema + client (PostgreSQL)
    src/schema/        # users, workspaces, whatsapp_settings, auto_reply_rules, conversations, messages, leads, subscriptions, workspace_members
```

## Routes (Frontend)
- `/` — Landing page with features, pricing, stats
- `/login` — Login page (dark theme)
- `/signup` — Signup page
- `/create-workspace` — Post-signup workspace creation
- `/dashboard` — Overview with stats, recent convs/leads
- `/dashboard/conversations` — Inbox with message thread
- `/dashboard/leads` — Lead CRM with status tracking
- `/dashboard/rules` — Auto-reply rules CRUD
- `/dashboard/analytics` — Charts (messages, leads, rules)
- `/dashboard/settings` — WhatsApp settings, team management, workspace
- `/dashboard/billing` — Plan comparison and Stripe checkout
- `/admin` — Admin panel (admin role only): overview, users, workspaces, subscriptions

## API Endpoints
All prefixed with `/api`:
- `POST /auth/signup`, `POST /auth/login`, `GET /auth/me`
- `GET/POST /workspaces`, `GET/PATCH /workspaces/:id`, `GET /workspaces/:id/stats`
- `GET/PUT /workspaces/:id/whatsapp-settings`
- `GET/POST /whatsapp/webhook` (public — for Meta verification)
- `GET/POST/PATCH/DELETE /workspaces/:id/rules/:ruleId`
- `GET /workspaces/:id/conversations`, `GET/PATCH /workspaces/:id/conversations/:id`, `POST .../reply`
- `GET /workspaces/:id/leads`, `PATCH .../leads/:id`, `GET .../leads/export`
- `GET /workspaces/:id/subscription`, `POST .../subscription/checkout`
- `POST /stripe/webhook` (raw body)
- `GET/POST/DELETE /workspaces/:id/team/:memberId`
- `GET /workspaces/:id/analytics`
- `GET /admin/users`, `GET /admin/workspaces`, `PATCH /admin/workspaces/:id`, `GET /admin/subscriptions`, `GET /admin/stats`

## Demo Accounts (password: `password123`)
- `admin@whatflow.com` — Super Admin (has admin panel access)
- `demo@acmecorp.com` — Regular user (Acme Corp workspace — Starter plan)
- `sarah@bloom.store` — Regular user (Bloom Store workspace — Pro plan)

## Environment Secrets
- `SESSION_SECRET` — Used for JWT signing
- `STRIPE_SECRET_KEY` — Stripe payments (optional)
- `STRIPE_WEBHOOK_SECRET` — Stripe webhook verification (optional)
- `STRIPE_PRICE_STARTER` — Stripe Price ID for Starter plan (optional)
- `STRIPE_PRICE_PRO` — Stripe Price ID for Pro plan (optional)

## Plans
| Plan    | Messages/month | Rules | Team members |
|---------|---------------|-------|--------------|
| Free    | 50            | 3     | 1            |
| Starter | 1,000         | 20    | 3            |
| Pro     | 5,000         | ∞     | ∞            |

## WhatsApp Integration
- Configure via `/dashboard/settings` → WhatsApp tab
- Webhook URL: `https://<domain>/api/whatsapp/webhook`
- Set verify token, phone number ID, and access token
- If access token is "mock" or absent, messages are logged but not sent (dev mode)
- Auto-reply rules matched by priority (higher first); supports `contains` and `exact` match types

## Development
- Both workflows auto-start: API server and Vite frontend
- API server builds with esbuild before starting (`pnpm run build && pnpm run start`)
- Frontend hot-reloads via Vite
- Run `pnpm run typecheck` at root to check all packages
