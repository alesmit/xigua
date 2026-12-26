"use client";

import { memo, useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { TimelineLine } from "@/lib/audio/plan";
import { HANZI_FONT, LANGUAGE, type Language, type LanguagePair } from "@/lib/languages";
import { ChevronIcon, PauseIcon, PlayIcon, RepeatIcon } from "./icons";

// The player page's client side: an <audio> element for the set's file, the
// transcript that follows it, and a bar with play/pause, seek, repeat and
// speed. It also tells the device what is playing, so the lock screen,
// headphones and media keys can show and control it.

// A sentence of the transcript: where it is in the file, its two texts and
// their readings (pinyin; empty for a language without one).
export type PlayerLine = TimelineLine & { source2: string; target2: string };

type Side = "source" | "target";
type Current = { index: number; side: Side };

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];

// What happens at the end: nothing, the whole set starts again, or the
// sentence being spoken starts again. The repeat button goes through them
// in this order.
const REPEATS = ["off", "set", "sentence"] as const;
type Repeat = (typeof REPEATS)[number];
const REPEAT_LABEL: Record<Repeat, string> = {
  off: "Repeat is off",
  set: "Repeating the set",
  sentence: "Repeating one sentence",
};

// After the user scrolls by hand the transcript stops following for this
// long, so they can look for a sentence without being pulled back.
const FOLLOW_AGAIN_AFTER_MS = 4000;

// With the screen off there are no animation frames, only the audio's
// `timeupdate` about four times a second. A repeated sentence then goes back
// this much before its end, inside the pause that closes it, so the start of
// the next one is not heard.
const HIDDEN_LEAD_MS = 250;

// "Previous" goes to the sentence before only this soon after the start of
// the one being spoken; later it goes back to that start.
const PREVIOUS_WITHIN_MS = 2000;

// The picture the device shows with what is playing.
const ARTWORK = [{ src: "/artwork.png", sizes: "512x512", type: "image/png" }];

// The sentence being spoken at `ms`: the last one that has started.
function lineAt(lines: PlayerLine[], ms: number): number {
  let low = 0;
  let high = lines.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (lines[middle].startMs <= ms) low = middle;
    else high = middle - 1;
  }
  return low;
}

// "1:05", "1:02:03".
function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  const pad = (n: number) => String(n).padStart(2, "0");
  const hours = Math.floor(s / 3600);
  return hours > 0 ? `${hours}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}` : `${Math.floor(s / 60)}:${pad(s % 60)}`;
}

type Props = { title: string; src: string; lines: PlayerLine[]; durationMs: number; languages: LanguagePair };

export function Player({ title, src, lines, durationMs, languages }: Props) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState<Current>({ index: 0, side: "source" });
  const [speed, setSpeed] = useState(1);
  const [failed, setFailed] = useState(false);
  const [repeat, setRepeat] = useState<Repeat>("off");
  // The same for the listeners below, and the sentence that is repeated.
  const repeating = useRef<Repeat>("off");
  const held = useRef(0);

  // Follow the sound: every frame while playing, and after each seek. The
  // state only changes when another sentence or side begins.
  useEffect(() => {
    const element = audio.current!;
    let frame = 0;
    const sync = () => {
      const ms = element.currentTime * 1000;
      const index = lineAt(lines, ms);
      const side: Side = ms >= lines[index].targetMs ? "target" : "source";
      setCurrent((was) => (was.index === index && was.side === side ? was : { index, side }));
    };
    const start = (index: number) => (element.currentTime = lines[index].startMs / 1000);
    const step = () => {
      // Repeating a sentence: when the sound runs into the next one, go
      // back. A seek is the user choosing another sentence, not that.
      if (repeating.current === "sentence" && !element.seeking) {
        const ms = element.currentTime * 1000 + (document.hidden ? HIDDEN_LEAD_MS : 0);
        if (lineAt(lines, ms) !== held.current) start(held.current);
      }
      sync();
    };
    const follow = () => {
      step();
      frame = requestAnimationFrame(follow);
    };
    // Where the sound is, for the device's own seek bar.
    const session = "mediaSession" in navigator ? navigator.mediaSession : null;
    const report = () => {
      if (!session || !Number.isFinite(element.duration)) return;
      try {
        session.setPositionState({
          duration: element.duration,
          playbackRate: element.playbackRate,
          position: Math.min(element.currentTime, element.duration),
        });
      } catch {
        // A browser that does not take a position shows no seek bar.
      }
    };
    const onPlay = () => {
      setPlaying(true);
      setFailed(false);
      cancelAnimationFrame(frame);
      follow();
      report();
    };
    const onPause = () => {
      setPlaying(false);
      cancelAnimationFrame(frame);
      sync();
      report();
    };
    const onSeeked = () => {
      held.current = lineAt(lines, element.currentTime * 1000);
      sync();
      report();
    };
    // Frames stop while the page is not on screen; this does not.
    const onTime = () => {
      if (document.hidden && !element.paused) step();
    };
    // The buttons of the lock screen, headphones and media keys. Previous
    // and next move by sentence.
    const actions: [MediaSessionAction, MediaSessionActionHandler | null][] = [
      ["play", () => void element.play().catch(() => {})],
      ["pause", () => element.pause()],
      [
        "previoustrack",
        () => {
          const ms = element.currentTime * 1000;
          const index = lineAt(lines, ms);
          start(ms - lines[index].startMs < PREVIOUS_WITHIN_MS ? Math.max(0, index - 1) : index);
        },
      ],
      [
        "nexttrack",
        () => {
          const index = lineAt(lines, element.currentTime * 1000);
          if (index < lines.length - 1) start(index + 1);
        },
      ],
      [
        "seekto",
        (details) => {
          if (details.seekTime !== undefined) element.currentTime = details.seekTime;
        },
      ],
    ];
    const handle = (on: boolean) => {
      for (const [action, handler] of actions) {
        try {
          session?.setActionHandler(action, on ? handler : null);
        } catch {
          // Not every browser knows every button.
        }
      }
    };
    handle(true);
    // The file ends when its last sentence does. (Repeating the set never
    // gets here: the element loops by itself.)
    const onEnded = () => {
      if (repeating.current !== "sentence") return;
      start(held.current);
      element.play().catch(() => {});
    };
    const onError = () => setFailed(true);
    element.addEventListener("play", onPlay);
    element.addEventListener("pause", onPause);
    element.addEventListener("seeked", onSeeked);
    element.addEventListener("ended", onEnded);
    element.addEventListener("timeupdate", onTime);
    element.addEventListener("ratechange", report);
    element.addEventListener("loadedmetadata", report);
    element.addEventListener("error", onError);
    // The user pressed Play to get here, so start; a browser that refuses
    // leaves the player paused, waiting for its play button.
    element.play().catch(() => {});
    return () => {
      // Also runs when the page is hidden (Next keeps it alive in the
      // background): the audio must not go on playing there.
      cancelAnimationFrame(frame);
      element.removeEventListener("play", onPlay);
      element.removeEventListener("pause", onPause);
      element.removeEventListener("seeked", onSeeked);
      element.removeEventListener("ended", onEnded);
      element.removeEventListener("timeupdate", onTime);
      element.removeEventListener("ratechange", report);
      element.removeEventListener("loadedmetadata", report);
      handle(false);
      if (session) session.metadata = null;
      element.removeEventListener("error", onError);
      element.pause();
    };
  }, [lines]);

  // What the device shows as playing: the sentence being spoken, with the
  // set as its album.
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    const line = lines[current.index];
    navigator.mediaSession.metadata = new MediaMetadata({
      title: line.target,
      artist: line.source,
      album: title,
      artwork: ARTWORK,
    });
  }, [lines, current.index, title]);

  const toggle = useCallback(() => {
    const element = audio.current!;
    if (element.paused) element.play().catch(() => {});
    else element.pause();
  }, []);

  // Space plays and pauses from anywhere on the page, except on a control
  // that uses the key itself. On a sentence of the transcript it must not
  // also "click" it, which would jump back to its start.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement;
      const onLine = target.closest("[data-line]") !== null;
      if (!onLine && target.closest("button, select, textarea, input:not([type=range])")) return;
      event.preventDefault();
      if (event.type === "keydown" && !event.repeat) toggle();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
    };
  }, [toggle]);

  const seek = useCallback((seconds: number) => {
    audio.current!.currentTime = seconds;
  }, []);

  const jump = useCallback(
    (ms: number) => {
      seek(ms / 1000);
      audio.current!.play().catch(() => {});
    },
    [seek],
  );

  const changeSpeed = (value: number) => {
    setSpeed(value);
    audio.current!.playbackRate = value;
  };

  const nextRepeat = () => {
    const element = audio.current!;
    const next = REPEATS[(REPEATS.indexOf(repeat) + 1) % REPEATS.length];
    repeating.current = next;
    held.current = lineAt(lines, element.currentTime * 1000);
    element.loop = next === "set";
    setRepeat(next);
  };

  return (
    <>
      <audio ref={audio} src={src} preload="auto" />
      <Transcript lines={lines} current={current} languages={languages} onJump={jump} />

      <div className="fixed inset-x-0 bottom-0 border-t border-line bg-panel">
        <div className="mx-auto flex min-h-12 w-full max-w-4xl items-center gap-3 px-4 py-2">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause" : "Play"}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform hover:bg-primary-hover motion-safe:active:scale-95"
          >
            {playing ? <PauseIcon className="size-5" /> : <PlayIcon className="size-5" />}
          </button>
          {failed ? (
            <p className="flex-1 text-sm text-danger">The audio could not be played. Reload the page to try again.</p>
          ) : (
            <SeekBar audio={audio} seconds={durationMs / 1000} onSeek={seek} />
          )}
          <button
            type="button"
            onClick={nextRepeat}
            aria-label={REPEAT_LABEL[repeat]}
            data-tooltip={REPEAT_LABEL[repeat]}
            className={`inline-flex size-8 shrink-0 items-center justify-center rounded-md hover:bg-foreground/6 ${
              repeat === "off" ? "text-muted hover:text-foreground" : "text-second"
            }`}
          >
            <RepeatIcon className="size-5" one={repeat === "sentence"} />
          </button>
          <span className="relative inline-flex shrink-0 items-center">
            <select
              aria-label="Speed"
              data-tooltip="Playback speed"
              value={speed}
              onChange={(e) => changeSpeed(Number(e.target.value))}
              className="appearance-none rounded-md border border-line bg-transparent py-1 pr-7 pl-2.5 text-sm tabular-nums outline-none hover:border-muted focus:border-primary-ink"
            >
              {SPEEDS.map((value) => (
                <option key={value} value={value}>
                  {value}×
                </option>
              ))}
            </select>
            <ChevronIcon className="pointer-events-none absolute right-2 size-3.5 rotate-90 text-muted" />
          </span>
        </div>
      </div>
    </>
  );
}

// The seek slider with the time played and the length of the file. It keeps
// the time to itself, so the transcript is not drawn again as it advances.
function SeekBar(props: {
  audio: RefObject<HTMLAudioElement | null>;
  seconds: number;
  onSeek: (seconds: number) => void;
}) {
  const { audio, seconds, onSeek } = props;
  const [time, setTime] = useState(0);

  useEffect(() => {
    const element = audio.current!;
    const update = () => setTime(element.currentTime);
    element.addEventListener("timeupdate", update);
    element.addEventListener("seeking", update);
    return () => {
      element.removeEventListener("timeupdate", update);
      element.removeEventListener("seeking", update);
    };
  }, [audio]);

  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 text-xs text-muted tabular-nums">
      <span>{clock(time)}</span>
      <input
        type="range"
        aria-label="Position"
        aria-valuetext={`${clock(time)} of ${clock(seconds)}`}
        min={0}
        max={seconds}
        step={0.1}
        value={Math.min(time, seconds)}
        onChange={(e) => {
          const to = Number(e.target.value);
          setTime(to);
          onSeek(to);
        }}
        className="min-w-0 flex-1 accent-primary"
      />
      <span>{clock(seconds)}</span>
    </div>
  );
}

const Transcript = memo(function Transcript(props: {
  lines: PlayerLine[];
  current: Current;
  languages: LanguagePair;
  onJump: (ms: number) => void;
}) {
  const { lines, current, languages, onJump } = props;
  const list = useRef<HTMLOListElement>(null);
  const scrolledByHandAt = useRef(0);

  useEffect(() => {
    const note = () => (scrolledByHandAt.current = Date.now());
    const events = ["wheel", "touchmove"] as const;
    events.forEach((name) => window.addEventListener(name, note, { passive: true }));
    return () => events.forEach((name) => window.removeEventListener(name, note));
  }, []);

  // Keep the sentence being spoken in the middle of the window.
  useEffect(() => {
    if (Date.now() - scrolledByHandAt.current < FOLLOW_AGAIN_AFTER_MS) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.current?.children[current.index]?.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
  }, [current.index]);

  return (
    <ol ref={list} className="flex flex-col gap-1 pb-32">
      {lines.map((line, index) => (
        <Line
          key={line.row}
          line={line}
          speaking={index === current.index ? current.side : null}
          languages={languages}
          onJump={onJump}
        />
      ))}
    </ol>
  );
});

// One sentence: source over target. The one being spoken is in full colour,
// with the side heard right now in green; the others are dimmed.
const Line = memo(function Line(props: {
  line: PlayerLine;
  speaking: Side | null;
  languages: LanguagePair;
  onJump: (ms: number) => void;
}) {
  const { line, speaking, languages, onJump } = props;
  return (
    <li>
      <button
        type="button"
        data-line
        aria-current={speaking ? "true" : undefined}
        onClick={() => onJump(line.startMs)}
        className={`-mx-3 flex w-[calc(100%+1.5rem)] flex-col gap-1 rounded-md px-3 py-2 text-left transition-opacity duration-300 hover:bg-foreground/6 ${
          speaking ? "" : "opacity-40 hover:opacity-80"
        }`}
      >
        <Text text={line.source} reading={line.source2} language={languages.source} speaking={speaking === "source"} />
        <Text text={line.target} reading={line.target2} language={languages.target} speaking={speaking === "target"} large />
      </button>
    </li>
  );
});

function Text(props: { text: string; reading: string; language: Language; speaking: boolean; large?: boolean }) {
  const chinese = props.language === "zh";
  const size = props.large ? (chinese ? "text-3xl" : "text-2xl") : chinese ? "text-xl" : "text-base";
  return (
    <span className={`block transition-colors duration-300 ${props.speaking ? "text-second" : ""}`}>
      <span
        lang={LANGUAGE[props.language].htmlLang}
        style={chinese ? { fontFamily: HANZI_FONT } : undefined}
        className={`block ${size} ${props.large ? "font-semibold" : ""}`}
      >
        {props.text}
      </span>
      {props.reading && <span className={`block text-sm ${props.speaking ? "" : "text-muted"}`}>{props.reading}</span>}
    </span>
  );
}
