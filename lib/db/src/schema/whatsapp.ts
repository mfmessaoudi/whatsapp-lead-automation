import { pgTable, uuid, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { workspacesTable } from "./workspaces";

export const whatsappProviderEnum = pgEnum("whatsapp_provider", ["meta", "twilio", "360dialog"]);

export const whatsappSettingsTable = pgTable("whatsapp_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspace_id: uuid("workspace_id").notNull().references(() => workspacesTable.id).unique(),
  provider: whatsappProviderEnum("provider").notNull(),
  phone_number_id: text("phone_number_id"),
  phone_number: text("phone_number"),
  access_token_encrypted: text("access_token_encrypted"),
  webhook_verify_token: text("webhook_verify_token"),
  default_reply: text("default_reply"),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
});

export const insertWhatsappSettingsSchema = createInsertSchema(whatsappSettingsTable).omit({ id: true, created_at: true, updated_at: true });
export type InsertWhatsappSettings = z.infer<typeof insertWhatsappSettingsSchema>;
export type WhatsappSettings = typeof whatsappSettingsTable.$inferSelect;
