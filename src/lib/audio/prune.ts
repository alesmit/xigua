import "server-only";
import { readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { db } from "@/db";
import { sentences, sets } from "@/db/schema";
import { planFor } from "./plan";
import { clipsDir } from "./storage";

// The clip cache would otherwise only grow: every preview of a sentence as
// it was typed, and every old wording of an edited sentence, stays on disk
// as raw PCM. This deletes the clip files that no saved set uses any more.
//
// A clip is kept while any set's plan contains it, and for a day after it
// was made whatever happens, so a sentence heard in the editor is still
// cached when the set is saved, and a running job never loses a clip.

const KEEP_UNUSED_MS = 24 * 60 * 60 * 1000;
// Pruning reads every set, so it runs at most this often.
const MIN_INTERVAL_MS = 60 * 60 * 1000;
let lastRun = 0;

export async function pruneClips() {
  const now = Date.now();
  if (now - lastRun < MIN_INTERVAL_MS) return;
  lastRun = now;

  const rows = await db.select({ setId: sentences.setId, source: sentences.source, target: sentences.target }).from(sentences);
  const rowsBySet = Map.groupBy(rows, (row) => row.setId);
  const used = new Set<string>();
  for (const set of await db.select().from(sets)) {
    for (const clip of planFor(set, rowsBySet.get(set.id) ?? []).clips) used.add(clip.hash);
  }

  const dir = clipsDir();
  let removed = 0;
  for (const name of await readdir(dir).catch(() => [])) {
    // Anything else in here is a temporary file left by a write that died.
    if (name.endsWith(".pcm") && used.has(name.slice(0, -".pcm".length))) continue;
    const file = path.join(dir, name);
    const info = await stat(file).catch(() => null);
    if (!info || now - info.mtimeMs < KEEP_UNUSED_MS) continue;
    await rm(file, { force: true });
    removed += 1;
  }
  if (removed) console.log(`Pruned ${removed} unused clip file(s).`);
}
