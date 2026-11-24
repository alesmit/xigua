import { index, integer, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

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

const audit = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  createdBy: integer("created_by").references(() => users.id, { onDelete: "set null" }),
  updatedBy: integer("updated_by").references(() => users.id, { onDelete: "set null" }),
};

// Pause and voice columns are added in step 4 (see docs/data-model.md).
export const sets = pgTable(
  "sets",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    uuid: uuid().notNull().unique().defaultRandom(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: varchar({ length: 200 }).notNull(),
    description: text().notNull().default(""),
    ...audit,
  },
  (t) => [index("sets_user_id_idx").on(t.userId)],
);

export type SentenceSet = typeof sets.$inferSelect;
