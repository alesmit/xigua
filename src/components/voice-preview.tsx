"use client";

import { useEffect, useRef, useState } from "react";
import type { VoiceChoice } from "@/lib/set-editor";

// Only one preview plays at a time, across all the buttons on the page.
let stopCurrent: (() => void) | null = null;

const previewUrl = (voice: VoiceChoice) =>
  `/api/voices/preview?${new URLSearchParams({ actor: voice.actor, speed: String(voice.speed), style: voice.style ?? "" })}`;

// The audio element hides the server's message, so ask for it again.
async function failureMessage(url: string) {
  const response = await fetch(url).catch(() => null);
  return (response && !response.ok && (await response.text())) || "Could not play the preview.";
}

// Plays a sample sentence in the voice as currently chosen in the editor
// (actor, speed and style), saved or not. `toggle` starts it, or stops it
// if it is loading or playing. Problems are reported through `onError`
// (null clears the last one).
export function useVoicePreview(voice: VoiceChoice, onError: (message: string | null) => void) {
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");
  const stop = useRef<(() => void) | null>(null);

  useEffect(() => () => stop.current?.(), []);

  // The audio element loads the sample itself and play() is called straight
  // from the click: Safari refuses to play audio that starts after a fetch.
  const play = () => {
    stopCurrent?.();
    onError(null);
    setState("loading");

    const url = previewUrl(voice);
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

  return { state, toggle: state === "idle" ? play : () => stop.current?.() };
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
