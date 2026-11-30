import "server-only";
import type { CatalogVoice } from "@/lib/voices";
import { synthesizeWithAzure } from "./azure";

// Every speech engine returns audio in this one format, so clips from
// different engines can be joined without conversion.
export const PCM = { sampleRate: 24000, bytesPerSample: 2, channels: 1 };

export type SynthesisRequest = {
  text: string;
  voice: CatalogVoice;
  speed: number; // multiplier, 1 = normal
  style: string | null;
};

// An error whose message is safe and useful to show to the user.
export class SpeechError extends Error {}

// Returns raw PCM (24 kHz, 16-bit, mono, little-endian).
// To add an engine: implement the same signature and add a case here.
export function synthesize(request: SynthesisRequest): Promise<Buffer> {
  switch (request.voice.provider) {
    case "azure":
      return synthesizeWithAzure(request);
  }
}
