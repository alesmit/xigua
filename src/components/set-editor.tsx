"use client";

import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useId, useLayoutEffect, useMemo, useState, useTransition } from "react";
import { saveSet, translateSentence } from "@/app/(app)/sets/actions";
import type { AudioState } from "@/lib/audio/status";
import { toPinyin } from "@/lib/pinyin";
import { LIMITS, type EditorData, type SetSettings, type VoiceChoice } from "@/lib/set-editor";
import {
  DEFAULT_TARGET_VOICE,
  MAX_TARGET_VOICES,
  PAUSE_MS,
  SPEED,
  findVoice,
  voicesFor,
  type VoiceLanguage,
} from "@/lib/voices";
import { AudioControl } from "./audio-control";
import { DeleteSetButton } from "./delete-set-button";
import { button, input, label } from "./ui";
import { useUnsavedChanges } from "./unsaved-changes";
import { VoicePreviewButton } from "./voice-preview";

// The whole set page: title, description, settings and sentences, saved
// together with one Save button. Nothing is stored until Save is pressed.

type Row = { key: string; uuid: string | null; source: string; target: string };

const toRows = (data: EditorData): Row[] =>
  data.sentences.map((s) => ({ key: s.uuid ?? crypto.randomUUID(), ...s }));

// What would be sent to the server; also used to detect unsaved changes.
const snapshot = (title: string, description: string, settings: SetSettings, rows: Row[]): EditorData => ({
  title,
  description,
  settings,
  sentences: rows.map(({ uuid, source, target }) => ({ uuid, source, target })),
});

type Props = { uuid: string; initial: EditorData; initialAudio: AudioState };

// Next keeps recently visited pages alive in the background, so discarded
// edits would otherwise reappear on return. Remount fresh when hidden.
export function SetEditor(props: Props) {
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((v) => v + 1), []);
  return <Editor key={visit} {...props} />;
}

function Editor({ uuid, initial, initialAudio }: Props) {
  const [audio, setAudio] = useState(initialAudio);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [settings, setSettings] = useState(initial.settings);
  const [rows, setRows] = useState(() => toRows(initial));
  const [message, setMessage] = useState<{ kind: "error" | "ok"; text: string } | null>(null);
  const [saving, startSaving] = useTransition();

  const current = snapshot(title, description, settings, rows);
  const dirty = JSON.stringify(current) !== saved;
  useUnsavedChanges(dirty);

  const save = () =>
    startSaving(async () => {
      const result = await saveSet(uuid, current);
      if ("error" in result) {
        setMessage({ kind: "error", text: result.error });
        return;
      }
      const { data } = result;
      setAudio(result.audio);
      setSaved(JSON.stringify(data));
      setTitle(data.title);
      setDescription(data.description);
      setSettings(data.settings);
      setRows(toRows(data));
      setMessage({ kind: "ok", text: "Saved." });
    });

  const updateRow = (key: string, patch: Partial<Row>) =>
    setRows((list) => list.map((row) => (row.key === key ? { ...row, ...patch } : row)));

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
    <div className="flex flex-col gap-10 pb-24">
      <section className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-4">
          <h1 className="truncate text-2xl font-semibold">{title || "Untitled set"}</h1>
          <DeleteSetButton uuid={uuid} title={initial.title} />
        </div>
        <AudioControl uuid={uuid} audio={audio} onChange={setAudio} unsaved={dirty} />
        <div>
          <label htmlFor="title" className={label}>
            Title
          </label>
          <input
            id="title"
            value={title}
            maxLength={LIMITS.titleLength}
            onChange={(e) => setTitle(e.target.value)}
            className={input}
          />
        </div>
        <div>
          <label htmlFor="description" className={label}>
            Description
          </label>
          <textarea
            id="description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={input}
          />
        </div>
        <Settings settings={settings} onChange={setSettings} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Sentences</h2>
        {rows.length === 0 && <p className="text-sm text-neutral-500">No sentences yet.</p>}
        <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={rows.map((r) => r.key)} strategy={verticalListSortingStrategy}>
            <ul className="flex flex-col gap-2">
              {rows.map((row) => (
                <SentenceRow
                  key={row.key}
                  row={row}
                  onChange={(patch) => updateRow(row.key, patch)}
                  onDelete={() => setRows((list) => list.filter((r) => r.key !== row.key))}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
        <div>
          <button
            type="button"
            className={button.secondary}
            disabled={rows.length >= LIMITS.sentences}
            onClick={() => setRows((list) => [...list, { key: crypto.randomUUID(), uuid: null, source: "", target: "" }])}
          >
            Add sentence
          </button>
        </div>
      </section>

      <div className="fixed inset-x-0 bottom-0 border-t border-neutral-200 bg-background dark:border-neutral-800">
        <div className="mx-auto flex h-16 w-full max-w-4xl items-center gap-4 px-4">
          <button type="button" className={button.primary} disabled={saving || !dirty} onClick={save}>
            {saving ? "Saving…" : "Save"}
          </button>
          {dirty && !saving && <p className="text-sm text-neutral-500">Unsaved changes</p>}
          {!dirty && message?.kind === "ok" && <p className="text-sm text-primary-ink">{message.text}</p>}
          {message?.kind === "error" && <p className="text-sm text-red-600">{message.text}</p>}
        </div>
      </div>
    </div>
  );
}

function SentenceRow({
  row,
  onChange,
  onDelete,
}: {
  row: Row;
  onChange: (patch: Partial<Row>) => void;
  onDelete: () => void;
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
        onChange({ target: result.text });
      }
    });

  const field = `${input} field-sizing-content min-h-[2.375rem] resize-none`;
  const noNewlines = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") e.preventDefault();
  };

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`flex items-start gap-2 rounded-xl border border-neutral-200 bg-background p-2 dark:border-neutral-800 ${isDragging ? "relative z-10 shadow-lg" : ""}`}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label="Drag to reorder"
        className="mt-1 cursor-grab touch-none rounded px-1 py-1.5 text-neutral-400 hover:text-foreground active:cursor-grabbing"
      >
        <svg width="12" height="18" viewBox="0 0 12 18" fill="currentColor" aria-hidden>
          {[3, 9, 15].flatMap((y) => [3, 9].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.5" />))}
        </svg>
      </button>

      <div className="min-w-0 flex-1">
        <textarea
          rows={1}
          aria-label="English"
          placeholder="English"
          value={row.source}
          maxLength={LIMITS.sentenceLength}
          onKeyDown={noNewlines}
          onChange={(e) => onChange({ source: e.target.value })}
          className={field}
        />
        {error && <p className="mt-1 px-1 text-sm text-red-600">{error}</p>}
      </div>

      <button
        type="button"
        onClick={translate}
        disabled={translating || !row.source.trim()}
        title="Translate English to Chinese"
        aria-label="Translate English to Chinese"
        className="mt-0.5 rounded-lg border border-neutral-300 px-2 py-1.5 text-sm hover:bg-black/5 disabled:opacity-40 dark:border-neutral-700 dark:hover:bg-white/10"
      >
        {translating ? "…" : "→"}
      </button>

      <div className="min-w-0 flex-1">
        <textarea
          rows={1}
          lang="zh-Hans"
          aria-label="Chinese"
          placeholder="中文"
          value={row.target}
          maxLength={LIMITS.sentenceLength}
          onKeyDown={noNewlines}
          onChange={(e) => onChange({ target: e.target.value })}
          className={field}
        />
        {pinyin && <p className="mt-1 px-1 text-sm text-neutral-500">{pinyin}</p>}
      </div>

      <button
        type="button"
        onClick={onDelete}
        aria-label="Delete sentence"
        title="Delete sentence"
        className="mt-0.5 rounded-lg px-2 py-1.5 text-sm text-neutral-500 hover:bg-red-100 hover:text-red-700 dark:text-neutral-400 dark:hover:bg-red-950 dark:hover:text-red-500"
      >
        ✕
      </button>
    </li>
  );
}

function Settings({ settings, onChange }: { settings: SetSettings; onChange: (s: SetSettings) => void }) {
  const setTarget = (index: number, voice: VoiceChoice) =>
    onChange({ ...settings, targetVoices: settings.targetVoices.map((v, i) => (i === index ? voice : v)) });

  return (
    <fieldset className="flex flex-col gap-4 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
      <legend className="px-1 text-sm font-medium">Audio settings</legend>

      <div className="grid grid-cols-2 gap-4">
        <PauseField
          id="pause-short"
          text="Short pause (ms)"
          hint="After the English sentence"
          value={settings.msPauseShort}
          onChange={(msPauseShort) => onChange({ ...settings, msPauseShort })}
        />
        <PauseField
          id="pause-long"
          text="Long pause (ms)"
          hint="Before the next sentence"
          value={settings.msPauseLong}
          onChange={(msPauseLong) => onChange({ ...settings, msPauseLong })}
        />
      </div>

      <VoiceFields
        title="English voice"
        language="source"
        voice={settings.sourceVoice}
        onChange={(sourceVoice) => onChange({ ...settings, sourceVoice })}
      />

      {settings.targetVoices.map((voice, index) => (
        <VoiceFields
          key={index}
          title={settings.targetVoices.length > 1 ? `Chinese voice ${index + 1}` : "Chinese voice"}
          language="target"
          voice={voice}
          onChange={(v) => setTarget(index, v)}
          onRemove={
            settings.targetVoices.length > 1
              ? () => onChange({ ...settings, targetVoices: settings.targetVoices.filter((_, i) => i !== index) })
              : undefined
          }
        />
      ))}

      {settings.targetVoices.length < MAX_TARGET_VOICES && (
        <div>
          <button
            type="button"
            className={button.secondary}
            onClick={() =>
              onChange({
                ...settings,
                targetVoices: [...settings.targetVoices, { actor: DEFAULT_TARGET_VOICE, speed: SPEED.default, style: null }],
              })
            }
          >
            Add Chinese voice
          </button>
        </div>
      )}
    </fieldset>
  );
}

function PauseField(props: { id: string; text: string; hint: string; value: number; onChange: (ms: number) => void }) {
  return (
    <div>
      <label htmlFor={props.id} className={label}>
        {props.text}
      </label>
      <input
        id={props.id}
        type="number"
        min={PAUSE_MS.min}
        max={PAUSE_MS.max}
        step={100}
        value={Number.isNaN(props.value) ? "" : props.value}
        onChange={(e) => props.onChange(e.target.valueAsNumber)}
        className={input}
      />
      <p className="mt-1 text-xs text-neutral-500">{props.hint}</p>
    </div>
  );
}

function VoiceFields({
  title,
  language,
  voice,
  onChange,
  onRemove,
}: {
  title: string;
  language: VoiceLanguage;
  voice: VoiceChoice;
  onChange: (voice: VoiceChoice) => void;
  onRemove?: () => void;
}) {
  const id = useId();
  const styles = findVoice(voice.actor)?.styles ?? [];
  const [previewError, setPreviewError] = useState<string | null>(null);

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-sm font-medium">{title}</span>
        {onRemove && (
          <button type="button" onClick={onRemove} className="text-sm text-red-600 hover:underline">
            Remove
          </button>
        )}
      </div>
      <div className="grid grid-cols-[1fr_auto_6rem] gap-3 sm:grid-cols-[1fr_auto_6rem_12rem]">
        <select
          aria-label={`${title}: actor`}
          value={voice.actor}
          // A style belongs to one actor, so changing actor clears it.
          onChange={(e) => onChange({ ...voice, actor: e.target.value, style: null })}
          className={input}
        >
          {voicesFor(language).map((v) => (
            <option key={v.id} value={v.id}>
              {v.label}
            </option>
          ))}
        </select>
        <VoicePreviewButton voice={voice} title={title} onError={setPreviewError} />
        <div className="relative">
          <input
            id={`${id}-speed`}
            aria-label={`${title}: speed`}
            type="number"
            min={SPEED.min}
            max={SPEED.max}
            step={SPEED.step}
            value={Number.isNaN(voice.speed) ? "" : voice.speed}
            onChange={(e) => onChange({ ...voice, speed: e.target.valueAsNumber })}
            className={`${input} pr-6`}
          />
          <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-sm text-neutral-400">×</span>
        </div>
        {styles.length > 0 && (
          <select
            aria-label={`${title}: style`}
            value={voice.style ?? ""}
            onChange={(e) => onChange({ ...voice, style: e.target.value || null })}
            className={`${input} col-span-3 sm:col-span-1`}
          >
            <option value="">Default style</option>
            {styles.map((style) => (
              <option key={style} value={style}>
                {style}
              </option>
            ))}
          </select>
        )}
      </div>
      {previewError && <p className="mt-1 text-xs text-red-600">{previewError}</p>}
    </div>
  );
}
