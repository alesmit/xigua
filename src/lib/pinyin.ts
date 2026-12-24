import { pinyin } from "pinyin-pro";

// Pinyin with tone marks for a Chinese sentence. Used live in the editor and
// again on the server when saving `sentences.source2` / `target2`.
export function toPinyin(text: string): string {
  if (!text.trim()) return "";
  return pinyin(text, { toneType: "symbol", nonZh: "consecutive" })
    // pinyin-pro puts a space before punctuation; remove it.
    .replace(/\s+([，。？！、；：,.?!;:])/g, "$1");
}
