import { pgTable, uuid, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const workspacePlanEnum = pgEnum("workspace_plan", ["free", "starter", "pro"]);
export const workspaceStatusEnum = pgEnum("workspace_status", ["active", "suspended"]);

export const workspacesTable = pgTable("workspaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  owner_id: uuid("owner_id").notNull().references(() => usersTable.id),
  name: text("name").notNull(),
  plan: workspacePlanEnum("plan").notNull().default("free"),
  status: workspaceStatusEnum("status").notNull().default("active"),
  billing_email: text("billing_email"),
  timezone: text("timezone").default("UTC"),
  stripe_customer_id: text("stripe_customer_id"),
  stripe_subscription_id: text("stripe_subscription_id"),
  created_at: timestamp("created_at").notNull().defaultNow(),
});

export const insertWorkspaceSchema = createInsertSchema(workspacesTable).omit({ id: true, created_at: true });
export type InsertWorkspace = z.infer<typeof insertWorkspaceSchema>;
export type Workspace = typeof workspacesTable.$inferSelect;
