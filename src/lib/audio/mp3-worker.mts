// Encodes one audio file. Runs in a worker thread, started by writeMp3() in
// generate.ts, so that minutes of MP3 encoding never hold up the server's
// requests.
//
// Node runs this file as it is: Next does not bundle it. So it may import
// only Node's own modules and packages from node_modules, never "@/..."
// paths, and may use only TypeScript that can be erased (no enums).
import { once } from "node:events";
import { createWriteStream } from "node:fs";
import { readFile } from "node:fs/promises";
import { parentPort, workerData } from "node:worker_threads";
import { Mp3Encoder } from "@breezystack/lamejs";

// What to encode: the PCM clip files and silences in order, the file to
// write, and the format of the PCM (16-bit samples).
export type Mp3Job = {
  steps: ({ file: string } | { silenceMs: number })[];
  out: string;
  channels: number;
  sampleRate: number;
  kbps: number;
};

const job = workerData as Mp3Job;
const encoder = new Mp3Encoder(job.channels, job.sampleRate, job.kbps);
// A write error (a full disk, say) is thrown here as an uncaught error,
// which the parent receives as the worker's "error" event.
const out = createWriteStream(job.out);
const write = async (chunk: Uint8Array) => {
  if (chunk.length && !out.write(chunk)) await once(out, "drain");
};

for (const step of job.steps) {
  if ("file" in step) {
    const pcm = await readFile(step.file);
    await write(encoder.encodeBuffer(new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 2))));
  } else {
    await write(encoder.encodeBuffer(new Int16Array(Math.round((step.silenceMs / 1000) * job.sampleRate))));
  }
}
await write(encoder.flush());
out.end();
await once(out, "finish");
parentPort?.postMessage("done");
