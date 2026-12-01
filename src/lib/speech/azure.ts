import "server-only";
import { SpeechError, type SynthesisRequest } from "./provider";

// Azure Speech, free tier (F0). The free tier allows only a small number of
// requests per minute, so calls are spaced out here and retried on 429.
const MAX_REQUESTS_PER_MINUTE = 18;
// One sentence is normally spoken in a second or two. Without a limit a
// request that never answers would hold its generation job for ever.
const TIMEOUT_MS = 30_000;
const recent: number[] = [];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForSlot() {
  for (;;) {
    const now = Date.now();
    while (recent.length && now - recent[0] > 60_000) recent.shift();
    if (recent.length < MAX_REQUESTS_PER_MINUTE) {
      recent.push(now);
      return;
    }
    await sleep(60_000 - (now - recent[0]) + 50);
  }
}

const escapeXml = (text: string) =>
  text.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);

function toSsml({ text, voice, speed, style }: SynthesisRequest): string {
  const locale = voice.providerVoice.split("-").slice(0, 2).join("-");
  const percent = Math.round((speed - 1) * 100);
  let body = `<prosody rate="${percent >= 0 ? "+" : ""}${percent}%">${escapeXml(text)}</prosody>`;
  if (style) body = `<mstts:express-as style="${escapeXml(style)}">${body}</mstts:express-as>`;
  return (
    `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" ` +
    `xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="${locale}">` +
    `<voice name="${voice.providerVoice}">${body}</voice></speak>`
  );
}

export async function synthesizeWithAzure(request: SynthesisRequest): Promise<Buffer> {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  if (!key || !region) throw new SpeechError("Speech is not set up yet.");

  for (let attempt = 1; ; attempt++) {
    await waitForSlot();
    let response: Response;
    try {
      response = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": key,
          "Content-Type": "application/ssml+xml",
          "X-Microsoft-OutputFormat": "raw-24khz-16bit-mono-pcm",
          "User-Agent": "xigua",
        },
        body: toSsml(request),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      // The timeout also covers downloading the audio.
      if (response.ok) return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      console.error("Azure Speech request failed", error);
      throw new SpeechError(
        error instanceof Error && error.name === "TimeoutError"
          ? "Azure Speech took too long to answer. Try again later."
          : "Could not reach Azure Speech. Try again later.",
      );
    }

    const detail = await response.text();
    console.error("Azure Speech error", response.status, detail);
    if (response.status === 429 && attempt < 6) {
      const retryAfter = Number(response.headers.get("retry-after"));
      await sleep((retryAfter > 0 ? retryAfter : 15) * 1000);
      continue;
    }
    if (response.status === 429) throw new SpeechError("Azure is rate-limiting requests. Try again in a few minutes.");
    if (response.status === 401) throw new SpeechError("The Azure Speech key or region is wrong.");
    if (response.status === 403) throw new SpeechError("The free monthly speech quota is used up.");
    if (response.status === 400) {
      throw new SpeechError(`Azure rejected the voice "${request.voice.label}" or its settings.`);
    }
    throw new SpeechError("Azure Speech failed. Try again later.");
  }
}
