"use client";

import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useTransition } from "react";
import { createSet, describeSet, saveSet, suggestSentences } from "@/app/(app)/sets/actions";
import { estimateDurationMs, formatDuration } from "@/lib/audio/duration";
import type { AudioState } from "@/lib/audio/status";
import { LANGUAGE, LANGUAGES, type Language, type LanguagePair } from "@/lib/languages";
import { AI_SENTENCES, LIMITS, defaultVoiceChoice, type EditorData, type SetSettings } from "@/lib/set-editor";
import { AudioControl } from "./audio-control";
import { AudioTimeline } from "./audio-timeline";
import { EmptyState } from "./empty-state";
import { CardsIcon, ChevronIcon, PlusIcon, SparklesIcon, SpeakerIcon } from "./icons";
import { SentenceRow, type Row } from "./sentence-row";
import { button } from "./ui";
import { GuardedLink, useUnsavedChanges } from "./unsaved-changes";

// The whole set page: title, description, settings and sentences, saved
// together with one Save button. Nothing is stored until Save is pressed.
// The new-set page is the same editor with no uuid: its first Save creates
// the set and moves to the set's own page.

const toRows = (data: EditorData): Row[] =>
  data.sentences.map((s) => ({ key: s.uuid ?? crypto.randomUUID(), ...s }));

// What is sent to the server on Save.
const snapshot = (
  title: string,
  description: string,
  languages: LanguagePair,
  settings: SetSettings,
  rows: Row[],
): EditorData => ({
  title,
  description,
  languages,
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

type AiNoteText = { kind: "error" | "info"; text: string };

// One AI button: runs `action` and keeps what there is to tell the user
// about it. An error and "not enough context" (`unclearText`) become the
// note shown under the field; a real answer goes to `onAnswer`.
function useAiAction<Answer extends object>(
  action: () => Promise<{ error: string } | { unclear: true } | Answer>,
  unclearText: string,
  onAnswer: (answer: Answer) => void,
) {
  const [running, start] = useTransition();
  const [note, setNote] = useState<AiNoteText | null>(null);
  const run = () =>
    start(async () => {
      const result = await action();
      if ("error" in result && typeof result.error === "string") {
        setNote({ kind: "error", text: result.error });
      } else if ("unclear" in result) {
        setNote({ kind: "info", text: unclearText });
      } else {
        setNote(null);
        onAnswer(result as Answer);
      }
    });
  return { running, note, run };
}

function AiNote({ note }: { note: AiNoteText | null }) {
  if (!note) return null;
  return (
    <p role="status" className={`text-sm ${note.kind === "error" ? "text-danger" : "text-muted"}`}>
      {note.text}
    </p>
  );
}

// One of the two language pickers on the new-set page.
function LanguageSelect(props: { label: string; value: Language; onChange: (language: Language) => void }) {
  return (
    // The browser's own arrow sits against the border, so the picker draws
    // its own, with room around it.
    <span className="relative inline-flex items-center">
      <select
        aria-label={props.label}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value as Language)}
        className="appearance-none rounded-md border border-line bg-transparent py-1 pr-8 pl-3 outline-none hover:border-muted focus:border-primary-ink"
      >
        {LANGUAGES.map((language) => (
          <option key={language} value={language}>
            {LANGUAGE[language].name}
          </option>
        ))}
      </select>
      <ChevronIcon className="pointer-events-none absolute right-2.5 size-3.5 rotate-90 text-muted" />
    </span>
  );
}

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
  const [languages, setLanguages] = useState(initial.languages);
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
  const describe = useAiAction(
    () => describeSet(title, rows.map(({ source, target }) => ({ source, target })), languages),
    "AI does not have enough context to write a description. Give the set a clearer title or add some sentences.",
    (answer) => setDescription(answer.text),
  );

  // The languages can be chosen until the set is saved for the first time.
  // Picking the other side's language swaps the two. A side whose language
  // changed goes back to that language's default voice.
  const chooseLanguage = (side: "source" | "target", language: Language) => {
    const other = side === "source" ? "target" : "source";
    const next = { ...languages, [side]: language, ...(languages[other] === language ? { [other]: languages[side] } : {}) };
    setLanguages(next);
    setSettings((current) => ({
      ...current,
      sourceVoice: next.source === languages.source ? current.sourceVoice : defaultVoiceChoice(next.source),
      targetVoices: next.target === languages.target ? current.targetVoices : [defaultVoiceChoice(next.target)],
    }));
  };

  const dirty =
    title !== saved.title ||
    description !== saved.description ||
    languages.source !== saved.languages.source ||
    languages.target !== saved.languages.target ||
    !sameSettings(settings, saved.settings) ||
    !sameSentences(rows, saved.sentences);
  useUnsavedChanges(dirty);

  // Audio is made from the saved set on every save. Compare what it was
  // made from with the page as it is now, to know whether a save would
  // change it.
  const spokenNow = useMemo(() => spoken(rows), [rows]);
  const spokenSaved = useMemo(() => spoken(saved.sentences), [saved]);
  const audioPending = !sameSettings(settings, saved.settings) || !samePairs(spokenNow, spokenSaved);

  // How long the audio is: the real length of a file that matches the page,
  // an estimate from the texts and settings on the page otherwise.
  const estimatedMs = useMemo(() => estimateDurationMs(spokenNow, settings, languages), [spokenNow, settings, languages]);
  const exactMs = !audioPending && audio.status === "ready" && !audio.stale ? audio.durationMs : null;

  const save = () =>
    startSaving(async () => {
      const current = snapshot(title, description, languages, settings, rows);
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
      setLanguages(data.languages);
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
  const suggest = useAiAction(
    () => suggestSentences(title, description, rows.map(({ source, target }) => ({ source, target })), languages),
    "AI does not have enough context to write sentences. Give the set a clearer title or description, or add some sentences.",
    (answer) =>
      setRows((list) =>
        [...list, ...answer.sentences.map((s) => ({ key: crypto.randomUUID(), uuid: null, ...s }))].slice(0, LIMITS.sentences),
      ),
  );
  const suggestLabel = (
    <>
      {suggest.running ? (
        <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
      ) : (
        <span className="text-second">
          <SparklesIcon />
        </span>
      )}
      {suggest.running ? "Writing sentences…" : `Add ${AI_SENTENCES} sentences with AI`}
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
    <div className="flex flex-col gap-6 pb-24">
      {/* Title and description look like plain text until hovered or focused. */}
      <section className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="min-w-48 flex-1 text-xl font-semibold">
            <input
              aria-label="Title"
              placeholder="Untitled set"
              autoFocus={!uuid}
              value={title}
              maxLength={LIMITS.titleLength}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              className="-ml-2 w-[calc(100%+0.5rem)] truncate rounded-md border border-transparent bg-transparent px-2 py-1 outline-none placeholder:text-muted hover:border-line focus:border-primary-ink"
            />
          </h1>
          {/* The languages: fixed once the set exists, chosen on the new-set page. */}
          {uuid ? (
            <p className="shrink-0 rounded-full border border-line px-2.5 py-0.5 text-sm text-muted">
              {LANGUAGE[languages.source].name} → {LANGUAGE[languages.target].name}
            </p>
          ) : (
            <div className="flex shrink-0 flex-wrap items-center gap-2 text-sm text-muted">
              <LanguageSelect label="Source language" value={languages.source} onChange={(l) => chooseLanguage("source", l)} />
              <span aria-hidden>→</span>
              <LanguageSelect label="Target language" value={languages.target} onChange={(l) => chooseLanguage("target", l)} />
            </div>
          )}
        </div>
        <div className="flex items-start gap-1">
          <textarea
            ref={descriptionRef}
            aria-label="Description"
            placeholder="Add a description…"
            rows={1}
            value={description}
            maxLength={LIMITS.descriptionLength}
            onChange={(e) => setDescription(e.target.value)}
            className="-ml-2 block min-w-0 flex-1 resize-none overflow-hidden rounded-md border border-transparent bg-transparent px-2 py-1 text-muted outline-none placeholder:text-muted hover:border-line focus:border-primary-ink"
          />
          <button
            type="button"
            onClick={describe.run}
            disabled={describe.running}
            data-tooltip="Fill with AI"
            aria-label="Fill description with AI"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-primary-ink/10 hover:text-primary-ink disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-muted"
          >
            {describe.running ? (
              <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
            ) : (
              <SparklesIcon className="size-4.5" />
            )}
          </button>
        </div>
        <AiNote note={describe.note} />
      </section>

      {/* The audio at a glance; the whole row opens its settings. */}
      <details className="group rounded-lg border border-line bg-panel">
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-3 py-2 text-sm hover:bg-foreground/6 [&::-webkit-details-marker]:hidden">
          <h2 className="flex items-center gap-1.5 font-semibold">
            <SpeakerIcon className="size-4.5 text-muted" />
            Audio
          </h2>
          <p className="text-muted">
            {1 + settings.targetVoices.length} voices · pauses {settings.msPauseShort / 1000} s / {settings.msPauseLong / 1000} s
            {spokenNow.length > 0 && (
              <>
                {" · "}
                <span
                  data-tooltip={
                    exactMs === null
                      ? "Estimated length of the audio. The exact length shows once the audio is ready."
                      : "Length of the audio"
                  }
                >
                  {formatDuration(exactMs ?? estimatedMs, exactMs === null)}
                </span>
              </>
            )}
          </p>
          <span className="ml-auto flex items-center gap-1 text-muted group-hover:text-foreground">
            <span className="group-open:hidden">Customize</span>
            <span className="hidden group-open:inline">Close</span>
            <ChevronIcon className="size-4 rotate-90 transition-transform group-open:-rotate-90" />
          </span>
        </summary>
        <div className="border-t border-line p-3">
          <AudioTimeline settings={settings} languages={languages} onChange={setSettings} />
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
              <button type="button" className={`${button.secondary} gap-1.5`} disabled={suggest.running} onClick={suggest.run}>
                {suggestLabel}
              </button>
            </div>
          </EmptyState>
        )}
        <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={rowKeys} strategy={verticalListSortingStrategy}>
            <ul className="flex flex-col gap-1">
              {rows.map((row) => (
                <SentenceRow
                  key={row.key}
                  row={row}
                  sourceLanguage={languages.source}
                  targetLanguage={languages.target}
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
          <div className="flex flex-wrap gap-2">
            <button type="button" className={`${button.secondary} gap-1.5`} disabled={rows.length >= LIMITS.sentences} onClick={addRow}>
              <PlusIcon />
              Add sentence
            </button>
            <button
              type="button"
              className={`${button.secondary} gap-1.5`}
              disabled={suggest.running || rows.length + AI_SENTENCES > LIMITS.sentences}
              onClick={suggest.run}
            >
              {suggestLabel}
            </button>
          </div>
        )}
        <AiNote note={suggest.note} />
      </section>

      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-panel">
        <div className="mx-auto flex min-h-12 w-full max-w-4xl flex-wrap items-center gap-2 px-4 py-2">
          <AudioControl
            uuid={uuid}
            audio={audio}
            onChange={setAudio}
            pending={audioPending}
            speakable={spokenNow.length > 0}
            empty={spokenSaved.length === 0}
          />
          {/* Flashcards are made of the saved sentences that have both texts. */}
          {uuid && spokenSaved.length > 0 && (
            <GuardedLink href={`/sets/${uuid}/cards`} className={`${button.secondary} gap-1.5`}>
              <CardsIcon />
              Study
            </GuardedLink>
          )}
          <div className="ml-auto flex items-center gap-4">
            {dirty && !saving && (
              <p className="flex items-center gap-1.5 text-sm text-muted">
                <span className="size-1.5 rounded-full bg-second" aria-hidden />
                Unsaved changes
              </p>
            )}
            {!dirty && message?.kind === "ok" && <p className="text-sm text-primary-ink motion-safe:animate-pop">{message.text}</p>}
            {message?.kind === "error" && <p className="text-sm text-danger">{message.text}</p>}
            <button type="button" className={button.primary} disabled={saving || !dirty} onClick={save}>
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
