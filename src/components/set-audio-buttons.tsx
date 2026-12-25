"use client";

import Link from "next/link";
import { useState } from "react";
import { audioPercent, type AudioState } from "@/lib/audio/status";
import { PlayIcon } from "./icons";
import { useAudioPolling } from "./use-audio-polling";

const iconClass =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-neutral-500 dark:text-neutral-400";

function DownloadIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-4.5"
    >
      <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
    </svg>
  );
}

// A ring that fills clockwise from the top as the audio is generated.
function ProgressRing({ percent }: { percent: number }) {
  const r = 8;
  const length = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 20 20" fill="none" strokeWidth="2.5" aria-hidden="true" className="size-4.5 -rotate-90">
      <circle cx="10" cy="10" r={r} className="stroke-neutral-300 dark:stroke-neutral-700" />
      <circle
        cx="10"
        cy="10"
        r={r}
        strokeLinecap="round"
        strokeDasharray={length}
        strokeDashoffset={length * (1 - percent / 100)}
        className="stroke-primary-ink transition-[stroke-dashoffset] duration-500"
      />
    </svg>
  );
}

// The play and download buttons of a row in the sets list. They are links
// only when the set's audio is ready and matches the saved set; while the
// audio is being generated they are disabled and the download one shows the
// progress, which it asks the server for every two seconds; otherwise they
// are disabled and their tooltip says why.
export function SetAudioButtons({ uuid, title, initial }: { uuid: string; title: string; initial: AudioState }) {
  const [audio, setAudio] = useState(initial);
  // A fresh render of the list (after a save, say) knows better than what
  // was polled before it.
  const [seen, setSeen] = useState(initial);
  if (seen !== initial) {
    setSeen(initial);
    setAudio(initial);
  }
  const generating = audio.status === "generating";

  useAudioPolling(uuid, generating, setAudio);

  if (audio.status === "ready" && !audio.stale) {
    return (
      <>
        <Link
          href={`/sets/${uuid}/play`}
          aria-label={`Play the audio of “${title}”`}
          data-tooltip="Play audio"
          className={`${iconClass} hover:bg-black/5 hover:text-primary-ink dark:hover:bg-white/10`}
        >
          <PlayIcon className="size-4.5" />
        </Link>
        <a
          href={`/api/sets/${uuid}/audio`}
          download
          aria-label={`Download the audio of “${title}”`}
          data-tooltip="Download audio"
          className={`${iconClass} hover:bg-black/5 hover:text-primary-ink dark:hover:bg-white/10`}
        >
          <DownloadIcon />
        </a>
      </>
    );
  }

  if (generating) {
    const percent = audioPercent(audio);
    return (
      <>
        <PlayDisabled title={title} why="The audio is being generated" />
        <button
          type="button"
          disabled
          aria-label={`The audio of “${title}” is being generated: ${percent}%`}
          data-tooltip={`The audio is being generated (${percent}%)`}
          className={iconClass}
        >
          <ProgressRing percent={percent} />
        </button>
      </>
    );
  }

  const why =
    audio.status === "failed"
      ? "Audio generation failed. Open the set to retry"
      : audio.status === "ready"
        ? "The audio is out of date. Open the set to regenerate it"
        : "No audio yet";
  return (
    <>
      <PlayDisabled title={title} why={why} />
      <button
        type="button"
        disabled
        aria-label={`Download the audio of “${title}”`}
        data-tooltip={why}
        className={`${iconClass} opacity-40`}
      >
        <DownloadIcon />
      </button>
    </>
  );
}

function PlayDisabled({ title, why }: { title: string; why: string }) {
  return (
    <button
      type="button"
      disabled
      aria-label={`Play the audio of “${title}”`}
      data-tooltip={why}
      className={`${iconClass} opacity-40`}
    >
      <PlayIcon className="size-4.5" />
    </button>
  );
}
