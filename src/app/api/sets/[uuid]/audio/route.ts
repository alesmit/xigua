import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { getCurrentUser } from "@/lib/auth";
import { buildPlan } from "@/lib/audio/plan";
import { setAudioPath } from "@/lib/audio/storage";
import { getSet } from "@/lib/sets";

// Downloads the generated audio file of a set the user owns, but only while
// it matches the saved set: an out-of-date file is never handed out.
export async function GET(_request: Request, { params }: RouteContext<"/api/sets/[uuid]/audio">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Not signed in", { status: 401 });

  const { uuid } = await params;
  const set = await getSet(user, uuid);
  if (!set || set.audioStatus !== "ready") return new Response("Not found", { status: 404 });
  if ((await buildPlan(set)).fingerprint !== set.audioFingerprint) return new Response("Not found", { status: 404 });

  const file = setAudioPath(set.uuid);
  const info = await stat(file).catch(() => null);
  if (!info) return new Response("Not found", { status: 404 });

  const asciiName = set.title.replace(/[^\w .-]+/g, "_").trim() || "set";
  return new Response(Readable.toWeb(createReadStream(file)) as ReadableStream, {
    headers: {
      "Content-Type": "audio/mpeg",
      "Content-Length": String(info.size),
      "Content-Disposition": `attachment; filename="${asciiName}.mp3"; filename*=UTF-8''${encodeURIComponent(set.title)}.mp3`,
      "Cache-Control": "private, no-store",
    },
  });
}
