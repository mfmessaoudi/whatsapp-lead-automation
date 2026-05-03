import { pgTable, uuid, text, timestamp, boolean, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { workspacesTable } from "./workspaces";

export const matchTypeEnum = pgEnum("match_type", ["exact", "contains"]);

export const autoReplyRulesTable = pgTable("auto_reply_rules", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspace_id: uuid("workspace_id").notNull().references(() => workspacesTable.id),
  name: text("name").notNull(),
  keyword: text("keyword").notNull(),
  match_type: matchTypeEnum("match_type").notNull().default("contains"),
  reply_message: text("reply_message").notNull(),
  priority: integer("priority").notNull().default(0),
  is_active: boolean("is_active").notNull().default(true),
  created_at: timestamp("created_at").notNull().defaultNow(),
});

export const insertRuleSchema = createInsertSchema(autoReplyRulesTable).omit({ id: true, created_at: true });
export type InsertRule = z.infer<typeof insertRuleSchema>;
export type AutoReplyRule = typeof autoReplyRulesTable.$inferSelect;
