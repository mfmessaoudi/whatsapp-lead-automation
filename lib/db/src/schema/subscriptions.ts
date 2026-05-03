import { pgTable, uuid, text, timestamp, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { workspacesTable } from "./workspaces";

export const subscriptionStatusEnum = pgEnum("subscription_status", ["active", "cancelled", "past_due", "trialing"]);

export const subscriptionsTable = pgTable("subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspace_id: uuid("workspace_id").notNull().references(() => workspacesTable.id).unique(),
  plan: text("plan").notNull().default("free"),
  status: subscriptionStatusEnum("status").notNull().default("active"),
  current_period_start: timestamp("current_period_start"),
  current_period_end: timestamp("current_period_end"),
  monthly_message_limit: integer("monthly_message_limit").notNull().default(50),
  max_rules: integer("max_rules").notNull().default(3),
  max_team_members: integer("max_team_members").notNull().default(1),
  stripe_subscription_id: text("stripe_subscription_id"),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
});

export const insertSubscriptionSchema = createInsertSchema(subscriptionsTable).omit({ id: true, created_at: true, updated_at: true });
export type InsertSubscription = z.infer<typeof insertSubscriptionSchema>;
export type Subscription = typeof subscriptionsTable.$inferSelect;
