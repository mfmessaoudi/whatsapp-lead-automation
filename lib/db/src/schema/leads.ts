import { pgTable, uuid, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { workspacesTable } from "./workspaces";

export const leadStatusEnum = pgEnum("lead_status", ["new", "contacted", "converted", "lost"]);

export const leadsTable = pgTable("leads", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspace_id: uuid("workspace_id").notNull().references(() => workspacesTable.id),
  name: text("name"),
  phone: text("phone").notNull(),
  source: text("source").default("whatsapp"),
  first_message: text("first_message"),
  status: leadStatusEnum("status").notNull().default("new"),
  notes: text("notes"),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
});

export const insertLeadSchema = createInsertSchema(leadsTable).omit({ id: true, created_at: true, updated_at: true });
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Lead = typeof leadsTable.$inferSelect;
