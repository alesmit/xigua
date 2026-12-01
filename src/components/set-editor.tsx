"use client";

import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useRouter } from "next/navigation";
import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useTransition } from "react";
import { createSet, describeSet, saveSet, suggestSentences, translateSentence } from "@/app/(app)/sets/actions";
import type { AudioState } from "@/lib/audio/status";
import { toPinyin } from "@/lib/pinyin";
import { AI_SENTENCES, LIMITS, type EditorData, type SetSettings, type VoiceChoice } from "@/lib/set-editor";
import { AudioControl } from "./audio-control";
import { AudioTimeline } from "./audio-timeline";
import { EmptyState } from "./empty-state";
import { ChevronIcon, PlusIcon, SparklesIcon } from "./icons";
import { button } from "./ui";
import { useUnsavedChanges } from "./unsaved-changes";
import { SpeakButton } from "./voice-preview";

// The whole set page: title, description, settings and sentences, saved
// together with one Save button. Nothing is stored until Save is pressed.
// The new-set page is the same editor with no uuid: its first Save creates
// the set and moves to the set's own page.

// The device's own modern Chinese typeface; nothing is downloaded.
const HANZI = '"PingFang SC", "HarmonyOS Sans SC", "Microsoft YaHei", "Noto Sans SC", "Noto Sans CJK SC", sans-serif';

// The dashed buttons under the sentence list.
const addButton =
  "flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-dashed border-neutral-300 py-3 text-sm font-medium text-neutral-500 hover:border-primary-ink hover:bg-primary-ink/5 hover:text-primary-ink disabled:opacity-50 disabled:hover:border-neutral-300 disabled:hover:bg-transparent disabled:hover:text-neutral-500 dark:border-neutral-700 dark:disabled:hover:border-neutral-700";

type Row = { key: string; uuid: string | null; source: string; target: string };

const toRows = (data: EditorData): Row[] =>
  data.sentences.map((s) => ({ key: s.uuid ?? crypto.randomUUID(), ...s }));

// What is sent to the server on Save.
const snapshot = (title: string, description: string, settings: SetSettings, rows: Row[]): EditorData => ({
  title,
  description,
  settings,
  sentences: rows.map(({ uuid, source, target }) => ({ uuid, source, target })),
});

// The comparisons below run on every keystroke, so they walk the lists and
// stop at the first difference instead of serialising the whole set.
const sameSettings = (a: SetSettings, b: SetSettings) => a === b || JSON.stringify(a) === JSON.stringify(b);
const sameSentences = (rows: Row[], saved: EditorData["sentences"]) =>
  rows.length === saved.length &&
  rows.every((row, i) => row.uuid === saved[i].uuid && row.source === saved[i].source && row.target === saved[i].target);

// The sentences the audio is made from, in order: the ones that have both
// texts. With the settings they decide the audio; title and description
// do not.
const spoken = (list: { source: string; target: string }[]) =>
  list.map((s) => [s.source.trim(), s.target.trim()]).filter(([source, target]) => source && target);
const samePairs = (a: string[][], b: string[][]) =>
  a.length === b.length && a.every((pair, i) => pair[0] === b[i][0] && pair[1] === b[i][1]);

type Props = { uuid: string | null; initial: EditorData; initialAudio: AudioState };

// Next keeps recently visited pages alive in the background, so discarded
// edits would otherwise reappear on return. Remount fresh when hidden.
export function SetEditor(props: Props) {
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((v) => v + 1), []);
  return <Editor key={visit} {...props} />;
}

function Editor({ uuid, initial, initialAudio }: Props) {
  const [audio, setAudio] = useState(initialAudio);
  // The set as last saved, to tell what has changed since.
  const [saved, setSaved] = useState(initial);
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [settings, setSettings] = useState(initial.settings);
  const [rows, setRows] = useState(() => toRows(initial));
  const [message, setMessage] = useState<{ kind: "error" | "ok"; text: string } | null>(null);
  const [saving, startSaving] = useTransition();
  const router = useRouter();

  // "Saved." is a short confirmation, not a permanent label.
  useEffect(() => {
    if (message?.kind !== "ok") return;
    const timer = setTimeout(() => setMessage(null), 3000);
    return () => clearTimeout(timer);
  }, [message]);

  // The description box is as tall as its text.
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const box = descriptionRef.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${box.scrollHeight + 2}px`;
  }, [description]);

  // "Fill with AI" writes a description from the title and sentences on
  // screen. It only changes the field; Save still stores it.
  const [describing, startDescribing] = useTransition();
  const [describeNote, setDescribeNote] = useState<{ kind: "error" | "info"; text: string } | null>(null);
  const describe = () =>
    startDescribing(async () => {
      const result = await describeSet(title, rows.map(({ source, target }) => ({ source, target })));
      if ("error" in result) {
        setDescribeNote({ kind: "error", text: result.error });
      } else if ("unclear" in result) {
        setDescribeNote({
          kind: "info",
          text: "AI does not have enough context to write a description. Give the set a clearer title or add some sentences.",
        });
      } else {
        setDescribeNote(null);
        setDescription(result.text);
      }
    });

  const dirty =
    title !== saved.title ||
    description !== saved.description ||
    !sameSettings(settings, saved.settings) ||
    !sameSentences(rows, saved.sentences);
  useUnsavedChanges(dirty);

  // Audio is made from the saved set on every save. Compare what it was
  // made from with the page as it is now, to know whether a save would
  // change it.
  const spokenNow = useMemo(() => spoken(rows), [rows]);
  const spokenSaved = useMemo(() => spoken(saved.sentences), [saved]);
  const audioPending = !sameSettings(settings, saved.settings) || !samePairs(spokenNow, spokenSaved);

  const save = () =>
    startSaving(async () => {
      const current = snapshot(title, description, settings, rows);
      if (!uuid) {
        const created = await createSet(current);
        if ("error" in created) {
          setMessage({ kind: "error", text: created.error });
          return;
        }
        // Nothing is unsaved any more, so leaving is not guarded.
        setSaved(current);
        setMessage(null);
        router.replace(`/sets/${created.uuid}`);
        return;
      }
      const result = await saveSet(uuid, current);
      if ("error" in result) {
        setMessage({ kind: "error", text: result.error });
        return;
      }
      const { data } = result;
      setAudio(result.audio);
      setSaved(data);
      setTitle(data.title);
      setDescription(data.description);
      setSettings(data.settings);
      setRows(toRows(data));
      setMessage({ kind: "ok", text: "Saved." });
    });

  // Stable, so typing in one row does not re-render the others (SentenceRow
  // is memoised).
  const updateRow = useCallback(
    (key: string, patch: Partial<Row>) => setRows((list) => list.map((row) => (row.key === key ? { ...row, ...patch } : row))),
    [],
  );
  const deleteRow = useCallback((key: string) => setRows((list) => list.filter((row) => row.key !== key)), []);

  const addRow = () =>
    setRows((list) => [...list, { key: crypto.randomUUID(), uuid: null, source: "", target: "" }]);

  // "Add sentences with AI" writes a few more sentences, in both languages,
  // from the title, description and sentences on screen. They are appended
  // as unsaved rows like hand-written ones.
  const [suggesting, startSuggesting] = useTransition();
  const [suggestNote, setSuggestNote] = useState<{ kind: "error" | "info"; text: string } | null>(null);
  const suggest = () =>
    startSuggesting(async () => {
      const result = await suggestSentences(title, description, rows.map(({ source, target }) => ({ source, target })));
      if ("error" in result) {
        setSuggestNote({ kind: "error", text: result.error });
      } else if ("unclear" in result) {
        setSuggestNote({
          kind: "info",
          text: "AI does not have enough context to write sentences. Give the set a clearer title or description, or add some sentences.",
        });
      } else {
        setSuggestNote(null);
        setRows((list) =>
          [...list, ...result.sentences.map((s) => ({ key: crypto.randomUUID(), uuid: null, ...s }))].slice(0, LIMITS.sentences),
        );
      }
    });
  const suggestLabel = (
    <>
      {suggesting ? (
        <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
      ) : (
        <SparklesIcon />
      )}
      {suggesting ? "Writing sentences…" : `Add ${AI_SENTENCES} sentences with AI`}
    </>
  );

  // The same array until a row is added, removed or moved: a new one makes
  // the sortable list re-render every row.
  const keyList = rows.map((row) => row.key).join(",");
  const rowKeys = useMemo(() => (keyList ? keyList.split(",") : []), [keyList]);

  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    setRows((list) =>
      arrayMove(
        list,
        list.findIndex((r) => r.key === active.id),
        list.findIndex((r) => r.key === over.id),
      ),
    );
  };

  return (
    <div className="flex flex-col gap-10 pb-32">
      {/* Title and description look like plain text until hovered or focused. */}
      <section className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">
          <input
            aria-label="Title"
            placeholder="Untitled set"
            autoFocus={!uuid}
            value={title}
            maxLength={LIMITS.titleLength}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            className="-mx-2 w-[calc(100%+1rem)] truncate rounded-lg border border-transparent bg-transparent px-2 py-1 outline-none placeholder:text-neutral-400 hover:border-neutral-300 focus:border-primary-ink dark:hover:border-neutral-700"
          />
        </h1>
        <div className="flex items-start gap-1">
          <textarea
            ref={descriptionRef}
            aria-label="Description"
            placeholder="Add a description…"
            rows={1}
            value={description}
            maxLength={LIMITS.descriptionLength}
            onChange={(e) => setDescription(e.target.value)}
            className="-ml-2 block min-w-0 flex-1 resize-none overflow-hidden rounded-lg border border-transparent bg-transparent px-2 py-1 text-neutral-600 outline-none placeholder:text-neutral-400 hover:border-neutral-300 focus:border-primary-ink dark:text-neutral-400 dark:placeholder:text-neutral-600 dark:hover:border-neutral-700"
          />
          <button
            type="button"
            onClick={describe}
            disabled={describing}
            data-tooltip="Fill with AI"
            aria-label="Fill description with AI"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-neutral-400 hover:bg-primary-ink/10 hover:text-primary-ink disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-neutral-400"
          >
            {describing ? (
              <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
            ) : (
              <SparklesIcon className="size-4.5" />
            )}
          </button>
        </div>
        {describeNote && (
          <p role="status" className={`text-sm ${describeNote.kind === "error" ? "text-red-600" : "text-neutral-500"}`}>
            {describeNote.text}
          </p>
        )}
      </section>

      <details className="group">
        <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 rounded-md [&::-webkit-details-marker]:hidden">
          <h2 className="text-lg font-semibold">Audio settings</h2>
          <ChevronIcon className="size-4 text-neutral-400 transition-transform group-open:rotate-90" />
        </summary>
        <div className="mt-3">
          <AudioTimeline settings={settings} onChange={setSettings} />
        </div>
      </details>

      <section aria-label="Sentences" className="flex flex-col gap-3">
        {rows.length === 0 && (
          <EmptyState title="No sentences yet" description="Add the sentences you want to hear in this set's audio.">
            <div className="flex flex-wrap justify-center gap-3">
              <button type="button" className={`${button.primary} gap-1.5`} onClick={addRow}>
                <PlusIcon />
                Add the first sentence
              </button>
              <button type="button" className={`${button.secondary} gap-1.5`} disabled={suggesting} onClick={suggest}>
                {suggestLabel}
              </button>
            </div>
          </EmptyState>
        )}
        <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={rowKeys} strategy={verticalListSortingStrategy}>
            <ul className="flex flex-col gap-4">
              {rows.map((row) => (
                <SentenceRow
                  key={row.key}
                  row={row}
                  sourceVoice={settings.sourceVoice}
                  targetVoice={settings.targetVoices[0]}
                  onChange={updateRow}
                  onDelete={deleteRow}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
        {rows.length > 0 && (
          <div className="flex flex-col gap-3 sm:flex-row">
            <button type="button" className={addButton} disabled={rows.length >= LIMITS.sentences} onClick={addRow}>
              <PlusIcon />
              Add sentence
            </button>
            <button
              type="button"
              className={addButton}
              disabled={suggesting || rows.length + AI_SENTENCES > LIMITS.sentences}
              onClick={suggest}
            >
              {suggestLabel}
            </button>
          </div>
        )}
        {suggestNote && (
          <p role="status" className={`text-sm ${suggestNote.kind === "error" ? "text-red-600" : "text-neutral-500"}`}>
            {suggestNote.text}
          </p>
        )}
      </section>

      <div className="fixed inset-x-0 bottom-0 border-t border-neutral-200 bg-background dark:border-neutral-800">
        <div className="mx-auto flex min-h-16 w-full max-w-4xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <AudioControl
            uuid={uuid}
            audio={audio}
            onChange={setAudio}
            pending={audioPending}
            speakable={spokenNow.length > 0}
            empty={spokenSaved.length === 0}
          />
          <div className="ml-auto flex items-center gap-4">
            {dirty && !saving && <p className="text-sm text-neutral-500">Unsaved changes</p>}
            {!dirty && message?.kind === "ok" && <p className="text-sm text-primary-ink motion-safe:animate-pop">{message.text}</p>}
            {message?.kind === "error" && <p className="text-sm text-red-600">{message.text}</p>}
            <button type="button" className={button.primary} disabled={saving || !dirty} onClick={save}>
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const SentenceRow = memo(function SentenceRow({
  row,
  sourceVoice,
  targetVoice,
  onChange,
  onDelete,
}: {
  row: Row;
  // The voices the play buttons speak with: the English voice and the first
  // Chinese voice, as currently chosen in the audio settings.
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
  const pinyin = useMemo(() => toPinyin(row.target), [row.target]);

  const translate = () =>
    startTranslating(async () => {
      const result = await translateSentence(row.source);
      if ("error" in result) {
        setError(result.error);
      } else {
        setError(null);
        onChange(row.key, { target: result.text });
      }
    });

  // The blocks draw the shape, so the fields inside have no box of their own.
  const field = "field-sizing-content resize-none overflow-hidden bg-transparent outline-none";
  const block =
    "flex min-h-14 min-w-0 flex-1 basis-0 items-center gap-2.5 rounded-2xl px-3 py-2 focus-within:outline-2 sm:min-h-18 focus-within:outline-offset-2 focus-within:outline-primary-ink";
  const noNewlines = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") e.preventDefault();
  };

  // Between the two blocks on wide screens; at the end of the English block
  // on narrow ones, where the blocks stack and a row of its own costs height.
  const translateButton = (visibility: string) => (
    <button
      type="button"
      onClick={translate}
      disabled={translating || !row.source.trim()}
      data-tooltip="Translate English to Chinese"
      aria-label="Translate English to Chinese"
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

  // Drawn like the audio timeline: an outlined English block, then a green
  // Chinese block, in the order they are heard.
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
            <SpeakButton text={row.source} voice={sourceVoice} label="English" onError={setError} />
            <textarea
              rows={1}
              aria-label="English"
              placeholder="English"
              value={row.source}
              maxLength={LIMITS.sentenceLength}
              onKeyDown={noNewlines}
              onChange={(e) => onChange(row.key, { source: e.target.value })}
              className={`${field} min-w-0 flex-1`}
            />
            {translateButton("inline-flex sm:hidden")}
          </div>

          {translateButton("hidden self-center sm:inline-flex")}

          <div className={`${block} bg-primary text-primary-foreground`}>
            <SpeakButton
              text={row.target}
              voice={targetVoice}
              label="Chinese"
              onError={setError}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 disabled:opacity-40 disabled:hover:bg-white/20"
            />
            <div className="min-w-0 flex-1">
              <textarea
                rows={1}
                lang="zh-Hans"
                aria-label="Chinese"
                placeholder="中文"
                value={row.target}
                maxLength={LIMITS.sentenceLength}
                onKeyDown={noNewlines}
                onChange={(e) => onChange(row.key, { target: e.target.value })}
                style={{ fontFamily: HANZI }}
                className={`${field} block w-full text-lg caret-white placeholder:text-white/50`}
              />
              {pinyin && <p className="text-xs text-white/75">{pinyin}</p>}
            </div>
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
