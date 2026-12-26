import { sql } from "drizzle-orm";
import { check, date, index, integer, numeric, pgTable, text, timestamp, unique, uuid, varchar } from "drizzle-orm/pg-core";
import { AUDIO_STATUSES } from "../lib/audio/status";
import { BOX_DAYS, CARD_DIRECTIONS } from "../lib/cards";
import { DEFAULT_LANGUAGES, LANGUAGES } from "../lib/languages";
import { DEFAULT_SOURCE_VOICE, DEFAULT_TARGET_VOICE, PAUSE_MS } from "../lib/voices";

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

const speed = (name: string) => numeric(name, { precision: 3, scale: 2 });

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
    // One of LANGUAGES (src/lib/languages.ts). Set when the set is created
    // and never changed afterwards.
    sourceLanguage: text("source_language", { enum: LANGUAGES }).notNull().default(DEFAULT_LANGUAGES.source),
    targetLanguage: text("target_language", { enum: LANGUAGES }).notNull().default(DEFAULT_LANGUAGES.target),
    msPauseLong: integer("ms_pause_long").notNull().default(PAUSE_MS.defaultLong),
    msPauseShort: integer("ms_pause_short").notNull().default(PAUSE_MS.defaultShort),
    // *_actor holds a voice catalog id (src/lib/voices.ts). Speed is a
    // multiplier, 1.00 = normal. Style is null unless the voice has styles.
    sourceVoiceActor: text("source_voice_actor").notNull().default(DEFAULT_SOURCE_VOICE),
    sourceVoiceSpeed: speed("source_voice_speed").notNull().default("1.00"),
    sourceVoiceStyle: text("source_voice_style"),
    targetVoice1Actor: text("target_voice_1_actor").notNull().default(DEFAULT_TARGET_VOICE),
    targetVoice1Speed: speed("target_voice_1_speed").notNull().default("1.00"),
    targetVoice1Style: text("target_voice_1_style"),
    targetVoice2Actor: text("target_voice_2_actor"),
    targetVoice2Speed: speed("target_voice_2_speed"),
    targetVoice2Style: text("target_voice_2_style"),
    targetVoice3Actor: text("target_voice_3_actor"),
    targetVoice3Speed: speed("target_voice_3_speed"),
    targetVoice3Style: text("target_voice_3_style"),
    // Generated audio file (src/lib/audio). One of AUDIO_STATUSES; the check
    // constraint below makes the database refuse anything else.
    audioStatus: text("audio_status", { enum: AUDIO_STATUSES }).notNull().default("none"),
    // Hash of the inputs the current file was built from; see src/lib/audio/plan.ts.
    audioFingerprint: text("audio_fingerprint"),
    audioProgressDone: integer("audio_progress_done").notNull().default(0),
    audioProgressTotal: integer("audio_progress_total").notNull().default(0),
    // Touched on every progress step; a stale value means the job died.
    audioProgressAt: timestamp("audio_progress_at", { withTimezone: true }),
    audioGeneratedAt: timestamp("audio_generated_at", { withTimezone: true }),
    audioError: text("audio_error"),
    ...audit,
  },
  (t) => [
    index("sets_user_id_idx").on(t.userId),
    check("sets_audio_status_check", sql`${t.audioStatus} in (${sql.raw(AUDIO_STATUSES.map((status) => `'${status}'`).join(", "))})`),
  ],
);

export type SentenceSet = typeof sets.$inferSelect;

export const sentences = pgTable(
  "sentences",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    uuid: uuid().notNull().unique().defaultRandom(),
    setId: integer("set_id")
      .notNull()
      .references(() => sets.id, { onDelete: "cascade" }),
    position: integer().notNull(),
    source: text().notNull().default(""),
    // The reading (pinyin) of `source` / `target` when that side's language
    // has one, generated on save (src/lib/pinyin.ts); empty otherwise.
    source2: text().notNull().default(""),
    target: text().notNull().default(""),
    target2: text().notNull().default(""),
    ...audit,
  },
  (t) => [index("sentences_set_id_position_idx").on(t.setId, t.position)],
);

// Flashcard progress (src/lib/cards.ts): where a sentence stands in one
// direction. A row appears the first time the card is answered; a sentence
// without one is a new card.
export const cards = pgTable(
  "cards",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    uuid: uuid().notNull().unique().defaultRandom(),
    sentenceId: integer("sentence_id")
      .notNull()
      .references(() => sentences.id, { onDelete: "cascade" }),
    // One of CARD_DIRECTIONS: which side is shown and which is recalled.
    direction: text({ enum: CARD_DIRECTIONS }).notNull(),
    // 1 to BOX_DAYS.length; a higher box rests longer.
    box: integer().notNull(),
    // The day it is asked again, in the learner's own time zone.
    dueOn: date("due_on").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("cards_sentence_id_direction_key").on(t.sentenceId, t.direction),
    check("cards_direction_check", sql`${t.direction} in (${sql.raw(CARD_DIRECTIONS.map((direction) => `'${direction}'`).join(", "))})`),
    check("cards_box_check", sql`${t.box} between 1 and ${sql.raw(String(BOX_DAYS.length))}`),
  ],
);

// Cache of synthesized clips, shared by all sets and users. One row per
// distinct (provider voice, speed, style, text). The audio itself is the
// file <STORAGE_DIR>/clips/<hash>.pcm.
export const audioClips = pgTable("audio_clips", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  uuid: uuid().notNull().unique().defaultRandom(),
  hash: text().notNull().unique(),
  voiceActor: text("voice_actor").notNull(),
  characters: integer().notNull(),
  durationMs: integer("duration_ms").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
