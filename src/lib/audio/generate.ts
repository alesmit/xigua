import "server-only";
import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { once } from "node:events";
import { Mp3Encoder } from "@breezystack/lamejs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { audioClips, sets, type SentenceSet } from "@/db/schema";
import { PCM, SpeechError, synthesize } from "@/lib/speech/provider";
import { buildPlan, type Clip, type Plan } from "./plan";
import { clipPath, ensureStorage, setAudioPath } from "./storage";

// Builds the audio file for one set. Runs in the background inside the app
// process; progress and the outcome are written to the `sets` row.

const MP3_KBPS = 48;
const running = new Set<number>();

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

async function writeMp3(plan: Plan, file: string) {
  const encoder = new Mp3Encoder(PCM.channels, PCM.sampleRate, MP3_KBPS);
  const tmp = `${file}.tmp`;
  const out = createWriteStream(tmp);
  // Always listened to, so a disk error (a full volume, say) fails this job
  // instead of crashing the server as an unhandled stream error.
  let failure: Error | null = null;
  out.on("error", (error) => {
    failure = error;
  });
  const write = async (chunk: Uint8Array) => {
    if (failure) throw failure;
    if (chunk.length && !out.write(chunk)) await once(out, "drain");
  };
  const encode = async (samples: Int16Array) => {
    // In slices, yielding in between, so the server stays responsive.
    const slice = 1152 * 200;
    for (let i = 0; i < samples.length; i += slice) {
      await write(encoder.encodeBuffer(samples.subarray(i, i + slice)));
      await new Promise((resolve) => setImmediate(resolve));
    }
  };

  try {
    for (const step of plan.steps) {
      if ("clip" in step) {
        const pcm = await readFile(clipPath(step.clip.hash));
        await encode(new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 2)));
      } else {
        await encode(new Int16Array(Math.round((step.silenceMs / 1000) * PCM.sampleRate)));
      }
    }
    await write(encoder.flush());
    out.end();
    await once(out, "finish");
    await rename(tmp, file);
  } catch (error) {
    out.destroy();
    await rm(tmp, { force: true }).catch(() => {});
    throw error;
  }
}

// Marks the set as generating and starts the job without waiting for it.
// Returns an error message if it cannot start.
export async function startGeneration(set: SentenceSet): Promise<string | null> {
  if (running.has(set.id)) return null;

  const plan = await buildPlan(set);
  if (plan.clips.length === 0) return "Add at least one sentence with both English and Chinese, and save.";

  await ensureStorage();
  const cached = await Promise.all(plan.clips.map(isCached));
  const missing = plan.clips.filter((_, i) => !cached[i]);

  running.add(set.id);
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

  void run(set, plan, missing).finally(() => running.delete(set.id));
  return null;
}

async function run(set: SentenceSet, plan: Plan, missing: Clip[]) {
  try {
    let done = plan.clips.length - missing.length;
    for (const clip of missing) {
      await getClip(clip);
      done += 1;
      await db.update(sets).set({ audioProgressDone: done, audioProgressAt: new Date() }).where(eq(sets.id, set.id));
    }
    await writeMp3(plan, setAudioPath(set.uuid));
    await db
      .update(sets)
      .set({ audioStatus: "ready", audioFingerprint: plan.fingerprint, audioGeneratedAt: new Date(), audioError: null })
      .where(eq(sets.id, set.id));
  } catch (error) {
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
