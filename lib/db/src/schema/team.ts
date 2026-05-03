import { pgTable, uuid, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { workspacesTable } from "./workspaces";
import { usersTable } from "./users";

export const teamRoleEnum = pgEnum("team_role", ["owner", "admin", "agent"]);

export const workspaceMembersTable = pgTable("workspace_members", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspace_id: uuid("workspace_id").notNull().references(() => workspacesTable.id),
  user_id: uuid("user_id").references(() => usersTable.id),
  email: text("email").notNull(),
  full_name: text("full_name"),
  role: teamRoleEnum("role").notNull().default("agent"),
  created_at: timestamp("created_at").notNull().defaultNow(),
});

export const insertMemberSchema = createInsertSchema(workspaceMembersTable).omit({ id: true, created_at: true });
export type InsertMember = z.infer<typeof insertMemberSchema>;
export type WorkspaceMember = typeof workspaceMembersTable.$inferSelect;
