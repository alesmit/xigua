"use client";

import { useEffect, useState, useTransition } from "react";
import { generateAudio, getAudio } from "@/app/(app)/sets/actions";
import { audioPercent, type AudioState } from "@/lib/audio/status";
import { button } from "./ui";

// Shows where the set's audio stands. Saving generates it, so there is no
// Generate button; the first line that applies wins:
//   unsaved edits that change the audio -> "Save to regenerate audio"
//   generating                          -> progress with a tooltip
//   ready and matching the saved set    -> "Download audio"
//   failed, out of date or missing      -> a note and a link to generate again
// Download is offered only for a file that matches what is on the page.

type Props = {
  // null on the new-set page: nothing is saved yet.
  uuid: string | null;
  audio: AudioState;
  onChange: (audio: AudioState) => void;
  // There are unsaved edits that would change the audio.
  pending: boolean;
  // The page as it is now has a sentence with both texts.
  speakable: boolean;
  // The saved set has no sentence with both texts, so it has no audio.
  empty: boolean;
};

export function AudioControl({ uuid, audio, onChange, pending, speakable, empty }: Props) {
  // An error from the link belongs to the audio state it happened in: saving
  // or generating gives a new state, and the old error goes away with it.
  const [error, setError] = useState<{ audio: AudioState; text: string } | null>(null);
  const [starting, startTransition] = useTransition();
  const generating = audio.status === "generating";

  // While generating, ask the server for progress: at once, because a page
  // reopened from the browser's memory may say "generating" about audio that
  // has finished since, then every two seconds.
  useEffect(() => {
    if (!generating || !uuid) return;
    let stopped = false;
    const poll = async () => {
      const result = await getAudio(uuid);
      if (!stopped && "audio" in result) onChange(result.audio);
    };
    void poll();
    const timer = setInterval(poll, 2000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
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

  if (pending) {
    if (!speakable) return null;
    return (
      <p className="text-sm text-neutral-500">
        {uuid && audio.status !== "none" ? "Save to regenerate audio" : "Save to generate audio"}
      </p>
    );
  }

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
          Generating audio{generating && audio.total > 0 ? ` ${audioPercent(audio)}%` : "…"}
        </button>
      </div>
    );
  }

  if (audio.status === "ready" && !audio.stale) {
    return (
      <a href={`/api/sets/${uuid}/audio`} download className={button.primary}>
        Download audio
      </a>
    );
  }

  if (!uuid || empty) return null;

  // Failed, made before the last change to the set, or never made.
  const failure = (error?.audio === audio ? error.text : null) ?? (audio.status === "failed" ? audio.error : null);
  const note = failure ?? (audio.status === "ready" ? "Audio is out of date." : "No audio yet.");
  const action = audio.status === "failed" ? "Retry" : audio.status === "ready" ? "Regenerate" : "Generate";
  return (
    <p className={`flex flex-wrap items-center gap-x-1.5 text-sm ${failure ? "text-red-600" : "text-neutral-500"}`}>
      {note}
      <button type="button" className="font-medium hover:underline" onClick={generate}>
        {action}
      </button>
    </p>
  );
}
