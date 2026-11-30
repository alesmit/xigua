"use client";

import { useEffect, useRef, useState } from "react";
import type { VoiceChoice } from "@/lib/set-editor";
import { button } from "./ui";

// Only one preview plays at a time, across all the buttons on the page.
let stopCurrent: (() => void) | null = null;

const icon = { viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": true, className: "size-4" } as const;

// Plays a sample sentence in the voice as currently chosen in the editor
// (actor, speed and style), saved or not. Pressing it again stops it.
// Problems are reported through `onError` (null clears the last one).
export function VoicePreviewButton(props: { voice: VoiceChoice; title: string; onError: (message: string | null) => void }) {
  const { voice, title, onError } = props;
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");
  const stop = useRef<(() => void) | null>(null);

  useEffect(() => () => stop.current?.(), []);

  // The audio element loads the sample itself and play() is called straight
  // from the click: Safari refuses to play audio that starts after a fetch.
  const play = () => {
    stopCurrent?.();
    onError(null);
    setState("loading");

    const query = new URLSearchParams({ actor: voice.actor, speed: String(voice.speed), style: voice.style ?? "" });
    const url = `/api/voices/preview?${query}`;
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
      // The audio element hides the server's message, so ask for it again.
      const response = await fetch(url).catch(() => null);
      onError((response && !response.ok && (await response.text())) || "Could not play the preview.");
    });
  };

  const label = state === "idle" ? "Play a sample" : "Stop the sample";
  return (
    <button
      type="button"
      className={`${button.icon} shrink-0`}
      aria-label={`${title}: ${label.toLowerCase()}`}
      title={label}
      onClick={state === "idle" ? play : () => stop.current?.()}
    >
      {state === "idle" && (
        <svg {...icon}>
          <path d="M8 5.5v13a.5.5 0 0 0 .77.42l10-6.5a.5.5 0 0 0 0-.84l-10-6.5A.5.5 0 0 0 8 5.5Z" />
        </svg>
      )}
      {state === "loading" && (
        <span className="size-3.5 animate-spin rounded-full border-2 border-neutral-400 border-t-transparent" aria-hidden />
      )}
      {state === "playing" && (
        <svg {...icon}>
          <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" />
        </svg>
      )}
    </button>
  );
}
