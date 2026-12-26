import { z } from "zod";
import { CARD_DIRECTIONS } from "./cards";
import { LIMITS } from "./set-editor";
import { LANGUAGES, type Language } from "./languages";
import { MAX_TARGET_VOICES, PAUSE_MS, SPEED, findVoice } from "./voices";

// The shapes the server accepts from the browser, as zod schemas. Server
// actions and route handlers can be called by anyone with any payload, so
// each one parses its arguments here before using them. Every rule carries
// the message shown to the user; `firstIssue` picks the one to show.

export const firstIssue = (error: z.ZodError) => error.issues[0]?.message ?? "Invalid input.";

const speedMessage = `Speed must be between ${SPEED.min} and ${SPEED.max}.`;
const pauseMessage = `Pauses must be whole numbers between ${PAUSE_MS.min} and ${PAUSE_MS.max} ms.`;
const voiceCountMessage = `Choose between 1 and ${MAX_TARGET_VOICES} voices for the second language.`;
const sentenceLengthMessage = `Sentences can be up to ${LIMITS.sentenceLength} characters.`;

// A voice as chosen in the audio settings: a catalog voice, a speed in
// range and a style that voice has.
export const voiceChoiceSchema = () =>
  z
    .object({
      actor: z.string("Unknown voice."),
      speed: z.number(speedMessage).min(SPEED.min, speedMessage).max(SPEED.max, speedMessage),
      style: z
        .string("Unknown voice style.")
        .nullish()
        .transform((style) => style || null),
    })
    .superRefine((choice, ctx) => {
      const voice = findVoice(choice.actor);
      if (!voice) {
        ctx.addIssue({ code: "custom", message: "Unknown voice." });
      } else if (choice.style && !voice.styles.includes(choice.style)) {
        ctx.addIssue({ code: "custom", message: "Unknown voice style." });
      }
    });

const pause = z.number(pauseMessage).int(pauseMessage).min(PAUSE_MS.min, pauseMessage).max(PAUSE_MS.max, pauseMessage);
const sentenceText = z.string().trim().max(LIMITS.sentenceLength, sentenceLengthMessage);

// A set's two languages: two of LANGUAGES, and not the same one twice.
const language = z.enum(LANGUAGES, "Unknown language.");
export const languagesSchema = z
  .object({ source: language, target: language }, "Unknown language.")
  .refine((pair) => pair.source !== pair.target, "Choose two different languages.");

const speaks = (actor: string, spoken: Language) => findVoice(actor)?.language === spoken;

// What the set editor sends on Save. Texts come out trimmed, and rows with
// no text at all are dropped before the number of sentences is checked.
export const setInputSchema = z
  .object({
    title: z.string("Title is required.").trim().min(1, "Title is required.").max(LIMITS.titleLength, "Title is too long."),
    description: z.string().trim().max(LIMITS.descriptionLength, "Description is too long."),
    languages: languagesSchema,
    settings: z.object({
      msPauseShort: pause,
      msPauseLong: pause,
      sourceVoice: voiceChoiceSchema(),
      targetVoices: z.array(voiceChoiceSchema(), voiceCountMessage).min(1, voiceCountMessage).max(MAX_TARGET_VOICES, voiceCountMessage),
    }),
    sentences: z
      .array(z.object({ uuid: z.string().nullish().transform((uuid) => uuid ?? null), source: sentenceText, target: sentenceText }))
      .transform((rows) => rows.filter((row) => row.source || row.target))
      .refine((rows) => rows.length <= LIMITS.sentences, `A set can hold up to ${LIMITS.sentences} sentences.`),
  })
  // Each side is spoken by voices of its own language.
  .refine(
    ({ languages, settings }) =>
      speaks(settings.sourceVoice.actor, languages.source) &&
      settings.targetVoices.every((voice) => speaks(voice.actor, languages.target)),
    "A voice does not speak the set's language.",
  );

export type SetInput = z.infer<typeof setInputSchema>;

// What the translate button sends: the sentence and the set's languages.
export const translateInputSchema = z.object({
  text: z
    .string("Nothing to translate.")
    .trim()
    .min(1, "Nothing to translate.")
    .max(LIMITS.sentenceLength, "Sentence is too long to translate."),
  languages: languagesSchema,
});

// What the AI buttons send: the set as it is on screen. Nothing here is
// stored, so over-long texts are cut to their limits instead of refused.
const cut = (max: number) =>
  z
    .string()
    .nullish()
    .transform((text) => (text ?? "").trim().slice(0, max));

export const aiContextSchema = z.object({
  languages: languagesSchema,
  title: cut(LIMITS.titleLength),
  description: cut(LIMITS.aiDescriptionLength),
  sentences: z
    .array(z.object({ source: cut(LIMITS.sentenceLength), target: cut(LIMITS.sentenceLength) }))
    .nullish()
    .transform((rows) => (rows ?? []).slice(0, LIMITS.sentences)),
});

// What the cards page sends after each answer: the sentence, the direction
// it was asked in, whether it was known and the day it is where the learner
// is (the server does not know their time zone).
export const cardAnswerSchema = z.object({
  sentence: z.uuid("Unknown card."),
  direction: z.enum(CARD_DIRECTIONS, "Unknown card."),
  knew: z.boolean("Invalid answer."),
  today: z.iso.date("Invalid date."),
});
