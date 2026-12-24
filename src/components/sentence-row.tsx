"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { memo, useMemo, useState, useTransition } from "react";
import { translateSentence } from "@/app/(app)/sets/actions";
import { HANZI_FONT, LANGUAGE, type Language } from "@/lib/languages";
import { toPinyin } from "@/lib/pinyin";
import { LIMITS, type VoiceChoice } from "@/lib/set-editor";
import { SpeakButton } from "./voice-preview";

// One sentence in the set editor's list: the source and target fields
// with their play buttons, the translate button, the drag handle and the
// bin. Memoised, so typing in one row does not re-render the others: the
// editor must pass stable `onChange` and `onDelete`.

// The blocks draw the shape, so the fields inside have no box of their own.
const field = "field-sizing-content resize-none overflow-hidden bg-transparent outline-none";

const noNewlines = (e: React.KeyboardEvent) => {
  if (e.key === "Enter") e.preventDefault();
};

// The text of one side, in that side's language. A language with a reading
// (Chinese) is set larger, in the device's Chinese typeface, with its
// pinyin under it, read-only and updating live. `filled` is the green
// target block, where text is white.
function SentenceField(props: { language: Language; value: string; filled: boolean; onChange: (value: string) => void }) {
  const info = LANGUAGE[props.language];
  const reading = useMemo(() => (info.reading ? toPinyin(props.value) : ""), [info.reading, props.value]);
  return (
    <div className="min-w-0 flex-1">
      <textarea
        rows={1}
        lang={info.htmlLang}
        aria-label={info.name}
        placeholder={info.nativeName}
        value={props.value}
        maxLength={LIMITS.sentenceLength}
        onKeyDown={noNewlines}
        onChange={(e) => props.onChange(e.target.value)}
        style={props.language === "zh" ? { fontFamily: HANZI_FONT } : undefined}
        className={`${field} block w-full ${info.reading ? "text-lg" : ""} ${props.filled ? "caret-white placeholder:text-white/50" : ""}`}
      />
      {reading && <p className={`text-xs ${props.filled ? "text-white/75" : "text-neutral-500"}`}>{reading}</p>}
    </div>
  );
}

// A sentence as the editor holds it. `key` identifies the row on screen and
// is the uuid once the sentence is saved.
export type Row = { key: string; uuid: string | null; source: string; target: string };

export const SentenceRow = memo(function SentenceRow({
  row,
  sourceLanguage,
  targetLanguage,
  sourceVoice,
  targetVoice,
  onChange,
  onDelete,
}: {
  row: Row;
  sourceLanguage: Language;
  targetLanguage: Language;
  // The voices the play buttons speak with: the source voice and the first
  // target voice, as currently chosen in the audio settings.
  sourceVoice: VoiceChoice;
  targetVoice: VoiceChoice;
  onChange: (key: string, patch: Partial<Row>) => void;
  onDelete: (key: string) => void;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: row.key,
  });
  const [translating, startTranslating] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const sourceName = LANGUAGE[sourceLanguage].name;
  const targetName = LANGUAGE[targetLanguage].name;
  const translateTitle = `Translate ${sourceName} to ${targetName}`;

  const translate = () =>
    startTranslating(async () => {
      const result = await translateSentence(row.source, { source: sourceLanguage, target: targetLanguage });
      if ("error" in result) {
        setError(result.error);
      } else {
        setError(null);
        onChange(row.key, { target: result.text });
      }
    });

  const block =
    "flex min-h-14 min-w-0 flex-1 basis-0 items-center gap-2.5 rounded-2xl px-3 py-2 focus-within:outline-2 sm:min-h-18 focus-within:outline-offset-2 focus-within:outline-primary-ink";

  // Between the two blocks on wide screens; at the end of the source block
  // on narrow ones, where the blocks stack and a row of its own costs height.
  const translateButton = (visibility: string) => (
    <button
      type="button"
      onClick={translate}
      disabled={translating || !row.source.trim()}
      data-tooltip={translateTitle}
      aria-label={translateTitle}
      className={`${visibility} size-8 shrink-0 items-center justify-center rounded-full text-neutral-400 hover:bg-primary-ink/10 hover:text-primary-ink disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-neutral-400`}
    >
      {translating ? (
        <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-4.5" aria-hidden>
          <path d="m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6" />
        </svg>
      )}
    </button>
  );

  // Drawn like the audio timeline: an outlined source block, then a green
  // target block, in the order they are heard.
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={isDragging ? "relative z-10 opacity-80" : ""}
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label="Drag to reorder" data-tooltip="Drag to reorder"
          className="shrink-0 cursor-grab touch-none max-sm:hidden rounded p-1 text-neutral-400 hover:text-foreground active:cursor-grabbing"
        >
          <svg width="12" height="18" viewBox="0 0 12 18" fill="currentColor" aria-hidden>
            {[3, 9, 15].flatMap((y) => [3, 9].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />))}
          </svg>
        </button>

        <div className="flex min-w-0 flex-1 flex-col items-stretch gap-1.5 sm:flex-row sm:gap-2">
          <div className={`${block} border border-primary-ink/50`}>
            <SpeakButton text={row.source} voice={sourceVoice} label={sourceName} onError={setError} />
            <SentenceField
              language={sourceLanguage}
              value={row.source}
              filled={false}
              onChange={(source) => onChange(row.key, { source })}
            />
            {translateButton("inline-flex sm:hidden")}
          </div>

          {translateButton("hidden self-center sm:inline-flex")}

          <div className={`${block} bg-primary text-primary-foreground`}>
            <SpeakButton
              text={row.target}
              voice={targetVoice}
              label={targetName}
              onError={setError}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 disabled:opacity-40 disabled:hover:bg-white/20"
            />
            <SentenceField
              language={targetLanguage}
              value={row.target}
              filled
              onChange={(target) => onChange(row.key, { target })}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onDelete(row.key)}
          aria-label="Delete sentence"
          data-tooltip="Delete sentence"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-neutral-400 hover:bg-red-100 hover:text-red-700 dark:hover:bg-red-950 dark:hover:text-red-500"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden>
            <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3" />
          </svg>
        </button>
      </div>
      {error && <p className="mt-1 text-sm text-red-600 sm:pl-8">{error}</p>}
    </li>
  );
});
