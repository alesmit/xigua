import { integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

// See docs/data-model.md for the meaning of each table and column.

export const users = pgTable("users", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  uuid: uuid().notNull().unique().defaultRandom(),
  email: text().notNull().unique(),
  name: text(),
  imageUrl: text("image_url"),
  googleSub: text("google_sub").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
