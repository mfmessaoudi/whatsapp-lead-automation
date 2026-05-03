import { pgTable, uuid, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { workspacesTable } from "./workspaces";

export const conversationStatusEnum = pgEnum("conversation_status", ["open", "closed"]);
export const messageDirectionEnum = pgEnum("message_direction", ["inbound", "outbound"]);
export const messageStatusEnum = pgEnum("message_status", ["delivered", "failed", "limit_exceeded", "pending"]);

export const conversationsTable = pgTable("conversations", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspace_id: uuid("workspace_id").notNull().references(() => workspacesTable.id),
  customer_phone: text("customer_phone").notNull(),
  customer_name: text("customer_name"),
  status: conversationStatusEnum("status").notNull().default("open"),
  last_message_at: timestamp("last_message_at").notNull().defaultNow(),
  last_message: text("last_message"),
  created_at: timestamp("created_at").notNull().defaultNow(),
});

export const messagesTable = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspace_id: uuid("workspace_id").notNull().references(() => workspacesTable.id),
  conversation_id: uuid("conversation_id").references(() => conversationsTable.id),
  direction: messageDirectionEnum("direction").notNull(),
  provider: text("provider"),
  phone_number: text("phone_number"),
  message_body: text("message_body").notNull(),
  status: messageStatusEnum("status").notNull().default("delivered"),
  billing_month: text("billing_month"),
  created_at: timestamp("created_at").notNull().defaultNow(),
});

export const insertConversationSchema = createInsertSchema(conversationsTable).omit({ id: true, created_at: true });
export const insertMessageSchema = createInsertSchema(messagesTable).omit({ id: true, created_at: true });
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Conversation = typeof conversationsTable.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messagesTable.$inferSelect;
