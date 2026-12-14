import type { SentenceSet } from "@/db/schema";

// Safe to import from client code (types only at runtime on the client).

// Every value `sets.audio_status` may hold; the column's type and its check
// constraint are built from this list (src/db/schema.ts).
export const AUDIO_STATUSES = ["none", "generating", "ready", "failed"] as const;
export type AudioStatus = (typeof AUDIO_STATUSES)[number];

export type AudioState = {
  status: AudioStatus;
  // True when a file exists but the saved set no longer matches it.
  stale: boolean;
  done: number;
  total: number;
  error: string | null;
  // Length of the file, when it is ready and matches the saved set and
  // the caller asked for it (the set page does, the sets list does not).
  durationMs: number | null;
};

// A set that has not been created yet has no audio.
export const NO_AUDIO: AudioState = { status: "none", stale: false, done: 0, total: 0, error: null, durationMs: null };

// Progress of a generating set as a whole percentage. It stops at 99: with
// every clip made the file still has to be written.
export const audioPercent = (audio: AudioState) =>
  audio.total > 0 ? Math.min(99, Math.floor((audio.done / audio.total) * 100)) : 0;

// A job that has not reported progress for this long is considered dead
// (for example the server restarted mid-generation).
const STALLED_AFTER_MS = 3 * 60 * 1000;

// `currentFingerprint` is the fingerprint of the set as saved now; it is only
// looked at for a `ready` set, so it may be null for any other. `durationMs`
// is passed on as it is.
export function audioState(
  set: SentenceSet,
  currentFingerprint: string | null,
  durationMs: number | null = null,
): AudioState {
  const base = { done: set.audioProgressDone, total: set.audioProgressTotal, error: null, stale: false, durationMs };

  if (set.audioStatus === "generating") {
    const lastProgress = set.audioProgressAt?.getTime() ?? 0;
    if (Date.now() - lastProgress > STALLED_AFTER_MS) {
      return { ...base, status: "failed", error: "Generation was interrupted. Please try again." };
    }
    return { ...base, status: "generating" };
  }
  if (set.audioStatus === "ready") {
    return { ...base, status: "ready", stale: set.audioFingerprint !== currentFingerprint };
  }
  if (set.audioStatus === "failed") {
    return { ...base, status: "failed", error: set.audioError ?? "Generation failed." };
  }
  return { ...base, status: "none" };
}
