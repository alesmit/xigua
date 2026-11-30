import { getCurrentUser } from "@/lib/auth";
import { getClip } from "@/lib/audio/generate";
import { makeClip } from "@/lib/audio/plan";
import { LIMITS } from "@/lib/set-editor";
import { PCM, SpeechError } from "@/lib/speech/provider";
import { PREVIEW_TEXT, SPEED, findVoice } from "@/lib/voices";

// Wraps raw PCM in a WAV header so a browser can play it as is.
function toWav(pcm: Buffer): Uint8Array<ArrayBuffer> {
  const header = Buffer.alloc(44);
  const blockAlign = PCM.channels * PCM.bytesPerSample;
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(PCM.channels, 22);
  header.writeUInt32LE(PCM.sampleRate, 24);
  header.writeUInt32LE(PCM.sampleRate * blockAlign, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(PCM.bytesPerSample * 8, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  const wav = new Uint8Array(44 + pcm.length);
  wav.set(header, 0);
  wav.set(pcm, 44);
  return wav;
}

// Speaks one sentence in one voice, so a voice, speed and style, or a
// sentence being written, can be heard on the set page before saving.
// Without `text` it is a fixed sample chosen by the voice's language. The
// clip goes through the same cache as set audio.
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Not signed in", { status: 401 });

  const params = new URL(request.url).searchParams;
  const voice = findVoice(params.get("actor") ?? "");
  const speed = Number(params.get("speed"));
  const style = params.get("style") || null;
  const text = params.get("text")?.trim() || null;
  if (!voice) return new Response("Unknown voice.", { status: 400 });
  if (!(speed >= SPEED.min && speed <= SPEED.max)) {
    return new Response(`Speed must be between ${SPEED.min} and ${SPEED.max}.`, { status: 400 });
  }
  if (style && !voice.styles.includes(style)) return new Response("Unknown voice style.", { status: 400 });

  if (text && text.length > LIMITS.sentenceLength) return new Response("Sentence is too long.", { status: 400 });

  try {
    const pcm = await getClip(makeClip(text ?? PREVIEW_TEXT[voice.language], { voice, speed, style }));
    return new Response(toWav(pcm), {
      headers: { "Content-Type": "audio/wav", "Cache-Control": "private, max-age=3600" },
    });
  } catch (error) {
    console.error("Voice preview failed", error);
    const message = error instanceof SpeechError ? error.message : "Could not play the preview.";
    return new Response(message, { status: 502 });
  }
}
