import "server-only";
import { mkdir } from "node:fs/promises";
import path from "node:path";

// Audio lives on disk under STORAGE_DIR (a Railway volume in production):
//   clips/<hash>.pcm     cached clips
//   sets/<set uuid>.mp3  finished files
const root = () => path.resolve(/*turbopackIgnore: true*/ process.env.STORAGE_DIR ?? "./storage");

export const clipsDir = () => path.join(root(), "clips");
export const clipPath = (hash: string) => path.join(clipsDir(), `${hash}.pcm`);
export const setAudioPath = (setUuid: string) => path.join(root(), "sets", `${setUuid}.mp3`);

export async function ensureStorage() {
  await mkdir(clipsDir(), { recursive: true });
  await mkdir(path.join(root(), "sets"), { recursive: true });
}
