import "server-only";
import { randomUUID } from "node:crypto";
import { readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Worker } from "node:worker_threads";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { audioClips, sets, type SentenceSet } from "@/db/schema";
import { PCM, SpeechError, synthesize } from "@/lib/speech/provider";
import type { Mp3Job } from "./mp3-worker.mts";
import { buildPlan, type Clip, type Plan } from "./plan";
import { pruneClips } from "./prune";
import { clipPath, ensureStorage, setAudioPath } from "./storage";

// Builds the audio file for one set. Runs in the background inside the app
// process; progress and the outcome are written to the `sets` row.

const MP3_KBPS = 48;

// The job that currently owns each set's audio, by set id. Starting a new
// job (a newer save) or cancelling replaces the entry; a job that finds it
// is no longer the current one stops without writing anything. In memory
// is enough: the app runs as a single instance.
const currentJob = new Map<number, symbol>();
const CANCELLED = new Error("Audio job superseded");

// Returns the clip's PCM, synthesizing it only if it is not cached yet.
// Also used by the voice preview, which may ask for the same clip at the
// same time as a generation job: hence the unique temporary file name.
export async function getClip(clip: Clip): Promise<Buffer> {
  const file = clipPath(clip.hash);
  try {
    return await readFile(file);
  } catch {
    // not cached
  }
  const pcm = await synthesize(clip);
  await ensureStorage();
  const tmp = `${file}.${randomUUID()}.tmp`;
  await writeFile(tmp, pcm);
  await rename(tmp, file);
  await db
    .insert(audioClips)
    .values({
      hash: clip.hash,
      voiceActor: clip.voice.id,
      characters: clip.text.length,
      durationMs: Math.round((pcm.length / PCM.bytesPerSample / PCM.sampleRate) * 1000),
    })
    .onConflictDoNothing();
  return pcm;
}

async function isCached(clip: Clip) {
  return stat(clipPath(clip.hash)).then(
    () => true,
    () => false,
  );
}

// Next does not bundle the worker; Node loads it from the source tree, which
// is there in development and on Railway alike (the app starts from the
// repository root).
const MP3_WORKER = path.join(/* turbopackIgnore: true */ process.cwd(), "src/lib/audio/mp3-worker.mts");
// How often a running encode checks that its job has not been superseded.
const CANCEL_CHECK_MS = 500;

// Encodes the plan into `file`, in a worker thread so the server stays
// responsive however long the audio is.
async function writeMp3(plan: Plan, file: string, live: () => boolean) {
  // Unique per job, so a superseded job cannot touch the new job's file.
  const tmp = `${file}.${randomUUID()}.tmp`;
  const job: Mp3Job = {
    steps: plan.steps.map((step) => ("clip" in step ? { file: clipPath(step.clip.hash) } : step)),
    out: tmp,
    channels: PCM.channels,
    sampleRate: PCM.sampleRate,
    kbps: MP3_KBPS,
  };

  const worker = new Worker(/* turbopackIgnore: true */ MP3_WORKER, { workerData: job });
  let watch: ReturnType<typeof setInterval> | undefined;
  try {
    await new Promise<void>((resolve, reject) => {
      let done = false;
      worker.once("message", () => {
        done = true;
        resolve();
      });
      // A failure inside the worker (a missing clip, a full disk) fails this job.
      worker.once("error", reject);
      worker.once("exit", () => {
        if (!done) reject(new Error("The MP3 encoder stopped before finishing"));
      });
      watch = setInterval(() => {
        if (!live()) reject(CANCELLED);
      }, CANCEL_CHECK_MS);
    });
    if (!live()) throw CANCELLED;
    await rename(tmp, file);
  } catch (error) {
    await worker.terminate();
    await rm(tmp, { force: true }).catch(() => {});
    throw error;
  } finally {
    clearInterval(watch);
  }
}

const speechReady = () => !!process.env.AZURE_SPEECH_KEY && !!process.env.AZURE_SPEECH_REGION;

// Called after every save, with the plan of what was just saved: brings the
// set's audio in line with it. Nothing to speak removes the audio; an unchanged plan (only
// the title or description changed, say) keeps the file; anything else
// starts a new job, which replaces one still running for an older save.
export async function syncAudio(set: SentenceSet, plan: Plan) {
  if (plan.clips.length === 0) {
    currentJob.delete(set.id);
    await rm(setAudioPath(set.uuid), { force: true }).catch(() => {});
    await db
      .update(sets)
      .set({ audioStatus: "none", audioFingerprint: null, audioError: null })
      .where(eq(sets.id, set.id));
    return;
  }
  if (set.audioStatus === "ready" && set.audioFingerprint === plan.fingerprint && !currentJob.has(set.id)) return;

  if (!speechReady()) {
    currentJob.delete(set.id);
    await db
      .update(sets)
      .set({ audioStatus: "failed", audioError: "Speech is not set up yet." })
      .where(eq(sets.id, set.id));
    return;
  }
  await start(set, plan);
}

// Generates again from the saved set (the Retry link). Returns an error
// message if it cannot start.
export async function startGeneration(set: SentenceSet): Promise<string | null> {
  if (!speechReady()) return "Speech is not set up yet.";
  const plan = await buildPlan(set);
  if (plan.clips.length === 0) return "Add at least one sentence with both English and Chinese, and save.";
  await start(set, plan);
  return null;
}

// Marks the set as generating and starts the job without waiting for it.
async function start(set: SentenceSet, plan: Plan) {
  await ensureStorage();
  const cached = await Promise.all(plan.clips.map(isCached));
  const missing = plan.clips.filter((_, i) => !cached[i]);

  const job = Symbol();
  currentJob.set(set.id, job);
  const live = () => currentJob.get(set.id) === job;
  await db
    .update(sets)
    .set({
      audioStatus: "generating",
      audioProgressDone: plan.clips.length - missing.length,
      audioProgressTotal: plan.clips.length,
      audioProgressAt: new Date(),
      audioError: null,
    })
    .where(eq(sets.id, set.id));

  void run(set, plan, missing, live).finally(() => {
    if (live()) currentJob.delete(set.id);
  });
}

async function run(set: SentenceSet, plan: Plan, missing: Clip[], live: () => boolean) {
  try {
    let done = plan.clips.length - missing.length;
    for (const clip of missing) {
      if (!live()) return;
      await getClip(clip);
      done += 1;
      if (!live()) return;
      await db.update(sets).set({ audioProgressDone: done, audioProgressAt: new Date() }).where(eq(sets.id, set.id));
    }
    await writeMp3(plan, setAudioPath(set.uuid), live);
    if (!live()) return;
    await db
      .update(sets)
      .set({ audioStatus: "ready", audioFingerprint: plan.fingerprint, audioGeneratedAt: new Date(), audioError: null })
      .where(eq(sets.id, set.id));
    // A finished job is a good moment to drop clips no set uses any more.
    void pruneClips().catch((error) => console.error("Could not prune the clip cache", error));
  } catch (error) {
    // A superseded job leaves the set's status to the job that replaced it.
    if (!live()) return;
    console.error("Audio generation failed for set", set.uuid, error);
    await db
      .update(sets)
      .set({
        audioStatus: "failed",
        audioError: error instanceof SpeechError ? error.message : "Something went wrong while generating the audio.",
      })
      .where(eq(sets.id, set.id));
  }
}
