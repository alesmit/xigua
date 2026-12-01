"use client";

import { useEffect } from "react";
import { audioFinished } from "@/app/(app)/sets/actions";
import type { AudioState } from "@/lib/audio/status";

const POLL_MS = 2000;

// While a set's audio is generating, asks the server where it stands and
// hands each answer to `onChange`: at once, because a page reopened from the
// browser's memory may say "generating" about audio that has finished since,
// then two seconds after each answer, so slow answers never pile up.
// `onChange` must be stable (a state setter).
export function useAudioPolling(uuid: string | null, generating: boolean, onChange: (audio: AudioState) => void) {
  useEffect(() => {
    if (!generating || !uuid) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const poll = async () => {
      const response = await fetch(`/api/sets/${uuid}/audio/status`, { cache: "no-store" }).catch(() => null);
      if (stopped) return;
      if (response?.ok) {
        const audio = (await response.json()) as AudioState;
        if (stopped) return;
        onChange(audio);
        if (audio.status !== "generating") {
          void audioFinished(uuid);
          return;
        }
      } else if (response?.status === 401 || response?.status === 404) {
        // Signed out, or the set is gone: nothing left to ask about.
        return;
      }
      timer = setTimeout(poll, POLL_MS);
    };
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [generating, uuid, onChange]);
}
