"use client";

import { useState } from "react";
import type { SetSettings, VoiceChoice } from "@/lib/set-editor";
import { DEFAULT_TARGET_VOICE, MAX_TARGET_VOICES, PAUSE_MS, SPEED, findVoice, voicesFor } from "@/lib/voices";
import { input } from "./ui";
import { useSentencePreview, useVoicePreview, type SentenceStep } from "./voice-preview";

// The audio settings of a set, drawn as one sentence the way it will be
// heard: the English voice, a short pause, each Chinese voice (short pause
// between them), then the long pause. Voices are blocks, pauses are gaps
// as wide as they are long. Selecting one opens its controls underneath.

// `index` -1 is the source (English) voice, 0..2 the target (Chinese) voices.
type Segment = { kind: "voice"; index: number } | { kind: "pause"; which: "short" | "long" };

const sameSegment = (a: Segment, b: Segment) =>
  a.kind === "voice" ? b.kind === "voice" && a.index === b.index : b.kind === "pause" && a.which === b.which;

const shortName = (actor: string) => findVoice(actor)?.label.split(" (")[0] ?? "Voice";
const seconds = (ms: number) => `${ms / 1000} s`;

function PlayIcon({ state }: { state: "idle" | "loading" | "playing" }) {
  if (state === "loading") {
    return <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />;
  }
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-4">
      {state === "idle" ? (
        <path d="M8 5.5v13a.5.5 0 0 0 .77.42l10-6.5a.5.5 0 0 0 0-.84l-10-6.5A.5.5 0 0 0 8 5.5Z" />
      ) : (
        <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" />
      )}
    </svg>
  );
}

// Round button on a voice block that plays that voice's sample.
function SampleButton(props: { voice: VoiceChoice; title: string; filled: boolean; onError: (message: string | null) => void }) {
  const { state, toggle } = useVoicePreview(props.voice, props.onError);
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`${props.title}: ${state === "idle" ? "play a sample" : "stop the sample"}`}
      title={state === "idle" ? "Play a sample" : "Stop the sample"}
      className={`relative z-10 inline-flex size-9 shrink-0 items-center justify-center rounded-full ${
        props.filled ? "bg-white/20 text-white hover:bg-white/30" : "border border-primary-ink/50 text-primary-ink hover:bg-primary-ink/10"
      }`}
    >
      <PlayIcon state={state} />
    </button>
  );
}

export function AudioTimeline({ settings, onChange }: { settings: SetSettings; onChange: (settings: SetSettings) => void }) {
  const [selected, setSelected] = useState<Segment>({ kind: "voice", index: -1 });
  const [error, setError] = useState<string | null>(null);
  const sentence = useSentencePreview(setError);

  const targets = settings.targetVoices;
  const segments: Segment[] = [{ kind: "voice", index: -1 }];
  targets.forEach((_, i) => segments.push({ kind: "pause", which: "short" }, { kind: "voice", index: i }));
  segments.push({ kind: "pause", which: "long" });

  const voiceAt = (index: number) => (index < 0 ? settings.sourceVoice : targets[index]);
  const setVoice = (index: number, voice: VoiceChoice) =>
    onChange(
      index < 0
        ? { ...settings, sourceVoice: voice }
        : { ...settings, targetVoices: targets.map((t, i) => (i === index ? voice : t)) },
    );
  const voiceTitle = (index: number) =>
    index < 0 ? "English voice" : targets.length > 1 ? `Chinese voice ${index + 1}` : "Chinese voice";
  const pauseMs = (which: "short" | "long") => (which === "short" ? settings.msPauseShort : settings.msPauseLong);

  const playSentence = () =>
    sentence.play(
      segments.map((s): SentenceStep => (s.kind === "voice" ? { voice: voiceAt(s.index) } : { pauseMs: pauseMs(s.which) })),
    );

  // A removed voice may leave the selection pointing past the end.
  const current: Segment =
    selected.kind === "voice" && selected.index >= targets.length ? { kind: "voice", index: -1 } : selected;
  const voice = current.kind === "voice" ? voiceAt(current.index) : null;
  const styles = voice ? (findVoice(voice.actor)?.styles ?? []) : [];

  return (
    <div className="flex flex-col gap-4">
      <style>{`@keyframes timeline-fill { from { transform: scaleX(0) } to { transform: scaleX(1) } }`}</style>

      <div className="-mx-1 flex items-stretch overflow-x-auto px-1 py-2">
        {segments.map((segment, i) => {
          const outline = sameSegment(segment, current) ? "outline-2 outline-offset-2 outline-primary-ink" : "outline-0";
          if (segment.kind === "pause") {
            const ms = pauseMs(segment.which);
            return (
              <button
                key={i}
                type="button"
                onClick={() => setSelected(segment)}
                aria-label={`${segment.which === "short" ? "Short" : "Long"} pause, ${seconds(ms)}`}
                title={segment.which === "short" ? "Short pause" : "Long pause"}
                style={{ width: `${1.5 + (ms / 1000) * 1.25}rem` }}
                className={`group mx-2 flex h-20 shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl ${outline}`}
              >
                <span className="text-xs text-neutral-500 group-hover:text-foreground">{seconds(ms)}</span>
                <span className="relative h-0.5 w-full overflow-hidden rounded-full bg-neutral-300 dark:bg-neutral-700">
                  {sentence.active === i && (
                    <span
                      className="absolute inset-0 origin-left bg-primary-ink"
                      style={{ animation: `timeline-fill ${ms}ms linear forwards` }}
                    />
                  )}
                </span>
                {/* Balances the label so the line sits on the blocks' centre. */}
                <span className="h-4" />
              </button>
            );
          }
          const v = voiceAt(segment.index);
          const isTarget = segment.index >= 0;
          return (
            <div
              key={i}
              className={`relative flex h-20 min-w-28 flex-1 basis-0 items-center gap-2.5 rounded-2xl px-3 transition-transform motion-reduce:transition-none ${outline} ${
                isTarget ? "bg-primary text-primary-foreground" : "border border-primary-ink/50"
              } ${sentence.active === i ? "-translate-y-1" : ""}`}
            >
              <button
                type="button"
                onClick={() => setSelected(segment)}
                aria-label={`Edit ${voiceTitle(segment.index)}`}
                className="absolute inset-0 rounded-2xl"
              />
              <SampleButton voice={v} title={voiceTitle(segment.index)} filled={isTarget} onError={setError} />
              <span className="pointer-events-none min-w-0">
                <span className="block truncate font-medium">{shortName(v.actor)}</span>
                <span className={`block truncate text-xs ${isTarget ? "text-white/75" : "text-neutral-500"}`}>
                  {isTarget ? "Chinese" : "English"}
                  , {v.speed}×
                  {v.style ? `, ${v.style}` : ""}
                </span>
              </span>
            </div>
          );
        })}
        <span
          className="flex h-20 shrink-0 items-center pl-1 text-lg text-neutral-400"
          title="Then the next sentence"
          aria-label="Then the next sentence"
        >
          ↻
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={sentence.active === null ? playSentence : sentence.stop}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary-hover"
        >
          <PlayIcon state={sentence.active === null ? "idle" : "playing"} />
          {sentence.active === null ? "Play one sentence" : "Stop"}
        </button>
        {targets.length < MAX_TARGET_VOICES && (
          <button
            type="button"
            onClick={() => {
              onChange({ ...settings, targetVoices: [...targets, { actor: DEFAULT_TARGET_VOICE, speed: SPEED.default, style: null }] });
              setSelected({ kind: "voice", index: targets.length });
            }}
            className="rounded-full border border-dashed border-neutral-400 px-4 py-2 text-sm hover:border-primary-ink hover:text-primary-ink"
          >
            Add Chinese voice
          </button>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>

      <div className="rounded-2xl bg-black/4 p-4 dark:bg-white/6">
        {current.kind === "voice" && voice ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{voiceTitle(current.index)}</span>
              {current.index >= 0 && targets.length > 1 && (
                <button
                  type="button"
                  className="text-sm text-neutral-500 hover:text-foreground hover:underline"
                  onClick={() => {
                    onChange({ ...settings, targetVoices: targets.filter((_, i) => i !== current.index) });
                    setSelected({ kind: "voice", index: -1 });
                  }}
                >
                  Remove this voice
                </button>
              )}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <select
                aria-label={`${voiceTitle(current.index)}: actor`}
                value={voice.actor}
                // A style belongs to one actor, so changing actor clears it.
                onChange={(e) => setVoice(current.index, { ...voice, actor: e.target.value, style: null })}
                className={`${input} min-w-0 flex-1`}
              >
                {voicesFor(current.index < 0 ? "source" : "target").map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
              {styles.length > 0 && (
                <select
                  aria-label={`${voiceTitle(current.index)}: style`}
                  value={voice.style ?? ""}
                  onChange={(e) => setVoice(current.index, { ...voice, style: e.target.value || null })}
                  className={`${input} sm:w-48`}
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
            <label className="flex items-center gap-3 text-sm">
              <span className="w-24 shrink-0">
                Speed: <span className="font-medium tabular-nums">{voice.speed}×</span>
              </span>
              <input
                type="range"
                min={SPEED.min}
                max={SPEED.max}
                step={SPEED.step}
                value={voice.speed}
                onChange={(e) => setVoice(current.index, { ...voice, speed: e.target.valueAsNumber })}
                className="w-full accent-primary"
              />
            </label>
          </div>
        ) : current.kind === "pause" ? (
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium">
              {current.which === "short" ? "Short pause" : "Long pause"}: {seconds(pauseMs(current.which))}
            </span>
            <input
              type="range"
              min={PAUSE_MS.min}
              max={PAUSE_MS.max}
              step={100}
              value={pauseMs(current.which)}
              onChange={(e) =>
                onChange({ ...settings, [current.which === "short" ? "msPauseShort" : "msPauseLong"]: e.target.valueAsNumber })
              }
              className="w-full accent-primary"
            />
            <span className="text-xs text-neutral-500">
              {current.which === "short"
                ? "After the English sentence, and between Chinese voices."
                : "Before the next sentence starts."}
            </span>
          </label>
        ) : null}
      </div>
    </div>
  );
}
