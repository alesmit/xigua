import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { getCurrentUser } from "@/lib/auth";
import { buildPlan } from "@/lib/audio/plan";
import { setAudioPath } from "@/lib/audio/storage";
import { getSet } from "@/lib/sets";

// The bytes a `Range: bytes=…` header asks for, of a file of `size` bytes:
// "from-to", "from-" or "-last". Null when the header is not one such range
// or lies outside the file.
function byteRange(header: string, size: number): { start: number; end: number } | null {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return start <= end && start < size ? { start, end } : null;
}

// Serves the generated audio file of a set the user owns, but only while
// it matches the saved set: an out-of-date file is never handed out. It is
// both the download and what the player plays; the player's browser asks
// for parts of the file (`Range`) to seek, and gets them with a 206.
export async function GET(request: Request, { params }: RouteContext<"/api/sets/[uuid]/audio">) {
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
  const headers = {
    "Content-Type": "audio/mpeg",
    "Accept-Ranges": "bytes",
    "Content-Disposition": `attachment; filename="${asciiName}.mp3"; filename*=UTF-8''${encodeURIComponent(set.title)}.mp3`,
    "Cache-Control": "private, no-store",
  };

  const asked = request.headers.get("range");
  if (!asked) {
    return new Response(Readable.toWeb(createReadStream(file)) as ReadableStream, {
      headers: { ...headers, "Content-Length": String(info.size) },
    });
  }
  const range = byteRange(asked, info.size);
  if (!range) {
    return new Response("Range not satisfiable", { status: 416, headers: { "Content-Range": `bytes */${info.size}` } });
  }
  return new Response(Readable.toWeb(createReadStream(file, range)) as ReadableStream, {
    status: 206,
    headers: {
      ...headers,
      "Content-Length": String(range.end - range.start + 1),
      "Content-Range": `bytes ${range.start}-${range.end}/${info.size}`,
    },
  });
}
