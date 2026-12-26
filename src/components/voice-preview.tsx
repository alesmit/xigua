"use client";

import { useEffect, useRef, useState } from "react";
import type { VoiceChoice } from "@/lib/set-editor";

// Only one preview plays at a time, across all the buttons on the page.
let stopCurrent: (() => void) | null = null;

// Without `text` the server speaks the fixed sample for the voice's language.
const previewUrl = (voice: VoiceChoice, text?: string) =>
  `/api/voices/preview?${new URLSearchParams({
    actor: voice.actor,
    speed: String(voice.speed),
    style: voice.style ?? "",
    ...(text ? { text } : {}),
  })}`;

// The audio element hides the server's message, so ask for it again.
async function failureMessage(url: string) {
  const response = await fetch(url).catch(() => null);
  return (response && !response.ok && (await response.text())) || "Could not play the preview.";
}

// Plays `text`, or the fixed sample sentence when there is none, in the
// voice as currently chosen in the editor (actor, speed and style), saved or
// not. `toggle` starts it, or stops it if it is loading or playing; `play`
// and `stop` do one or the other whatever the state. Problems are reported
// through `onError` (null clears the last one).
export function useVoicePreview(voice: VoiceChoice, onError: (message: string | null) => void, text?: string) {
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");
  const stop = useRef<(() => void) | null>(null);

  useEffect(() => () => stop.current?.(), []);

  // The audio element loads the sample itself and play() is called straight
  // from the click: Safari refuses to play audio that starts after a fetch.
  const play = () => {
    stopCurrent?.();
    onError(null);
    setState("loading");

    const url = previewUrl(voice, text?.trim());
    const audio = new Audio(url);
    let stopped = false;
    const finish = () => {
      stopped = true;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      if (stopCurrent === finish) stopCurrent = null;
      stop.current = null;
      setState("idle");
    };
    stopCurrent = stop.current = finish;

    audio.onplaying = () => setState("playing");
    audio.onended = finish;
    audio.play().catch(async () => {
      if (stopped) return;
      finish();
      onError(await failureMessage(url));
    });
  };

  const halt = () => stop.current?.();
  return { state, play, stop: halt, toggle: state === "idle" ? play : halt };
}

// One step of a sentence preview: a voice's sample, or a silence.
export type SentenceStep = { voice: VoiceChoice } | { pauseMs: number };

// Plays voice samples and pauses one after the other, the way one sentence
// sounds in the audio file. `active` is the index of the step being played.
// One audio element is reused for every sample: the first play() comes
// straight from the click, which is what lets Safari play the later ones.
export function useSentencePreview(onError: (message: string | null) => void) {
  const [active, setActive] = useState<number | null>(null);
  const stop = useRef<(() => void) | null>(null);

  useEffect(() => () => stop.current?.(), []);

  const play = (steps: SentenceStep[]) => {
    stopCurrent?.();
    onError(null);

    const audio = new Audio();
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = () => {
      stopped = true;
      clearTimeout(timer);
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      if (stopCurrent === finish) stopCurrent = null;
      stop.current = null;
      setActive(null);
    };
    stopCurrent = stop.current = finish;

    const run = (index: number) => {
      if (stopped) return;
      if (index >= steps.length) return finish();
      setActive(index);
      const step = steps[index];
      if ("pauseMs" in step) {
        timer = setTimeout(() => run(index + 1), step.pauseMs);
        return;
      }
      const url = previewUrl(step.voice);
      audio.src = url;
      audio.onended = () => run(index + 1);
      audio.play().catch(async () => {
        if (stopped) return;
        finish();
        onError(await failureMessage(url));
      });
    };
    run(0);
  };

  return { active, play, stop: () => stop.current?.() };
}

export function PlayIcon({ state }: { state: "idle" | "loading" | "playing" }) {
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

// Round button that speaks `text` in `voice`; disabled while there is no
// text. `label` names what is spoken, by its language ("English", "Chinese").
export function SpeakButton(props: {
  text: string;
  voice: VoiceChoice;
  label: string;
  onError: (message: string | null) => void;
  className?: string;
}) {
  const { state, toggle } = useVoicePreview(props.voice, props.onError, props.text);
  const title = state === "idle" ? `Listen to the ${props.label}` : "Stop";
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={!props.text.trim()}
      aria-label={title}
      data-tooltip={title}
      className={
        props.className ??
        "inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-primary-ink/50 text-primary-ink hover:bg-primary-ink/10 disabled:opacity-40 disabled:hover:bg-transparent"
      }
    >
      <PlayIcon state={state} />
    </button>
  );
}
