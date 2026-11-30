"use client";

import { useEffect, useState, useTransition } from "react";
import { generateAudio, getAudio } from "@/app/(app)/sets/actions";
import type { AudioState } from "@/lib/audio/status";
import { button } from "./ui";

// One control that changes with the audio's state:
//   nothing yet / failed -> "Generate audio"
//   generating           -> disabled progress button with a tooltip
//   ready                -> "Download audio", plus a warning ending in a
//                           "Click to regenerate" link if the set changed since
// Generation always uses the saved set, so it is disabled while there are
// unsaved edits, and while the saved set has no complete sentence.

type Props = {
  // null on the new-set page: there is nothing saved to generate from yet.
  uuid: string | null;
  audio: AudioState;
  onChange: (audio: AudioState) => void;
  unsaved: boolean;
  // The saved set has no sentence with both texts, so there is nothing to generate.
  empty: boolean;
};

export function AudioControl({ uuid, audio, onChange, unsaved, empty }: Props) {
  // An error belongs to the audio state it happened in: saving or generating
  // gives a new state, and the old error goes away with it.
  const [error, setError] = useState<{ audio: AudioState; text: string } | null>(null);
  const [starting, startTransition] = useTransition();
  const generating = audio.status === "generating";

  // While generating, ask the server for progress every two seconds.
  useEffect(() => {
    if (!generating || !uuid) return;
    const timer = setInterval(async () => {
      const result = await getAudio(uuid);
      if ("audio" in result) onChange(result.audio);
    }, 2000);
    return () => clearInterval(timer);
  }, [generating, uuid, onChange]);

  const generate = () =>
    startTransition(async () => {
      if (!uuid) return;
      const result = await generateAudio(uuid);
      if ("error" in result) {
        setError({ audio, text: result.error });
      } else {
        setError(null);
        onChange(result.audio);
      }
    });

  const blocked = unsaved
    ? "Save your changes first"
    : empty
      ? "Add a sentence with both English and Chinese first"
      : undefined;
  const message = (error?.audio === audio ? error.text : null) ?? (audio.status === "failed" ? audio.error : null);

  if (generating || starting) {
    return (
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled
          data-tooltip="The audio is being generated. The first time can take several minutes; you can leave this page and come back."
          className={`${button.secondary} gap-2`}
        >
          <span className="size-3.5 animate-spin rounded-full border-2 border-neutral-400 border-t-transparent" aria-hidden />
          Generating audio{generating && audio.total > 0 ? ` ${audio.done}/${audio.total}` : "…"}
        </button>
      </div>
    );
  }

  if (audio.status === "ready") {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <a href={`/api/sets/${uuid}/audio`} download className={button.primary}>
          Download audio
        </a>
        {audio.stale && (
          <p className="flex items-center gap-1.5 text-sm text-amber-600">
            <span data-tooltip="The set has changed since this audio was generated.">
              <span aria-hidden>⚠</span> Out of date.
            </span>
            <button
              type="button"
              className="hover:underline disabled:opacity-50 disabled:hover:no-underline"
              disabled={!!blocked}
              data-tooltip={blocked}
              aria-description={blocked}
              onClick={generate}
            >
              Click to regenerate
            </button>
          </p>
        )}
        {message && <p className="text-sm text-red-600">{message}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" className={button.primary} disabled={!!blocked} data-tooltip={blocked} aria-description={blocked} onClick={generate}>
        Generate audio
      </button>
      {message && <p className="text-sm text-red-600">{message}</p>}
    </div>
  );
}
