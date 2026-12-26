"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore } from "react";
import { answerCard } from "@/app/(app)/sets/actions";
import {
  CARD_DIRECTIONS,
  NEW_CARDS_PER_SESSION,
  daysBetween,
  isDue,
  nextProgress,
  type Card,
  type CardDirection,
  type CardProgress,
} from "@/lib/cards";
import { HANZI_FONT, LANGUAGE, type Language, type LanguagePair } from "@/lib/languages";
import type { VoiceChoice } from "@/lib/set-editor";
import { Mascot } from "./mascot";
import { button } from "./ui";
import { useToday } from "./use-today";
import { PlayIcon, useVoicePreview } from "./voice-preview";

// The cards page's client side: a switch for the direction, two options,
// and one card at a time. Each answer is stored as it is given; the page
// itself keeps where every card stands, so it never waits for the server.

type Side = "source" | "target";
type Progress = Record<string, Card["progress"]>;

// What is remembered in the browser between visits.
type Prefs = { direction: CardDirection; pinyin: boolean; speak: boolean };
const DEFAULT_PREFS: Prefs = { direction: "source_to_target", pinyin: true, speak: true };
const PREFS_KEY = "cards";

// Used instead of localStorage when the browser refuses it.
let unsaved = "";
const prefsListeners = new Set<() => void>();

function subscribeToPrefs(listener: () => void) {
  prefsListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    prefsListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readPrefs() {
  try {
    return localStorage.getItem(PREFS_KEY) ?? unsaved;
  } catch {
    return unsaved;
  }
}

function parsePrefs(raw: string): Prefs {
  try {
    const saved = JSON.parse(raw) as Partial<Prefs>;
    return {
      direction: CARD_DIRECTIONS.includes(saved.direction!) ? saved.direction! : DEFAULT_PREFS.direction,
      pinyin: typeof saved.pinyin === "boolean" ? saved.pinyin : DEFAULT_PREFS.pinyin,
      speak: typeof saved.speak === "boolean" ? saved.speak : DEFAULT_PREFS.speak,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function usePrefs() {
  const raw = useSyncExternalStore(subscribeToPrefs, readPrefs, () => "");
  const prefs = useMemo(() => parsePrefs(raw), [raw]);
  const change = (changes: Partial<Prefs>) => {
    unsaved = JSON.stringify({ ...prefs, ...changes });
    try {
      localStorage.setItem(PREFS_KEY, unsaved);
    } catch {
      // Storage unavailable: the choice lasts until the page is reloaded.
    }
    prefsListeners.forEach((listener) => listener());
  };
  return [prefs, change] as const;
}

// A number that looks random but is the same every time for the same text,
// so the day's due cards come in a mixed order without an impure render.
function scramble(text: string) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}

// One session: every card that is due, mixed, then a few new ones in the
// order of the set.
function buildQueue(cards: Card[], progress: Progress, direction: CardDirection, today: string): string[] {
  const due = cards
    .filter((card) => isDue(progress[card.uuid][direction], today))
    .map((card) => ({ uuid: card.uuid, order: scramble(card.uuid + today) }))
    .sort((a, b) => a.order - b.order)
    .map((card) => card.uuid);
  const fresh = cards.filter((card) => progress[card.uuid][direction] === null).slice(0, NEW_CARDS_PER_SESSION);
  return [...due, ...fresh.map((card) => card.uuid)];
}

// A missed card comes back after this many others.
const RETRY_AFTER = 3;

const promptSide = (direction: CardDirection): Side => (direction === "source_to_target" ? "source" : "target");

type Props = {
  cards: Card[];
  languages: LanguagePair;
  // The set's first target voice, which speaks the target side.
  voice: VoiceChoice;
};

// Next keeps recently visited pages alive in the background; coming back
// starts a new session from what is stored, like opening the page.
export function Flashcards(props: Props) {
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((v) => v + 1), []);
  return <Study key={visit} {...props} />;
}

function Study({ cards, languages, voice }: Props) {
  const today = useToday();
  const [prefs, changePrefs] = usePrefs();
  const [progress, setProgress] = useState<Progress>(() => Object.fromEntries(cards.map((card) => [card.uuid, card.progress])));
  // Counts the sessions started on this visit, so "more new cards" gets a fresh one.
  const [round, setRound] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const direction = prefs.direction;

  const answer = useCallback(
    (uuid: string, knew: boolean) => {
      if (!today) return;
      setProgress((was) => ({
        ...was,
        [uuid]: { ...was[uuid], [direction]: nextProgress(was[uuid][direction], knew, today) },
      }));
      answerCard({ sentence: uuid, direction, knew, today })
        .then((result) => setError("error" in result ? `Could not save the answer: ${result.error}` : null))
        .catch(() => setError("Could not save the answer. Check your connection."));
    },
    [direction, today],
  );

  // The server does not know what day it is here, so nothing is drawn there.
  if (!today) return <div className="min-h-80" />;

  const hasReading = LANGUAGE[languages.source].reading || LANGUAGE[languages.target].reading;
  const name = (side: Side) => LANGUAGE[languages[side]].name;
  const label = (way: CardDirection) => {
    const from = promptSide(way);
    return `${name(from)} → ${name(from === "source" ? "target" : "source")}`;
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div role="group" aria-label="Direction" className="inline-flex rounded-lg border border-neutral-300 p-0.5 dark:border-neutral-700">
          {CARD_DIRECTIONS.map((way) => {
            const due = cards.filter((card) => isDue(progress[card.uuid][way], today)).length;
            return (
              <button
                key={way}
                type="button"
                aria-pressed={way === direction}
                onClick={() => changePrefs({ direction: way })}
                className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium ${
                  way === direction ? "bg-primary text-primary-foreground" : "text-neutral-500 hover:bg-black/5 dark:hover:bg-white/10"
                }`}
              >
                {label(way)}
                {due > 0 && (
                  <span
                    aria-label={`${due} due`}
                    className={`rounded-full px-1.5 text-xs tabular-nums ${
                      way === direction ? "bg-primary-foreground/20" : "bg-primary-ink/15 text-primary-ink"
                    }`}
                  >
                    {due}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          {hasReading && (
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={prefs.pinyin}
                onChange={(event) => changePrefs({ pinyin: event.target.checked })}
                className="size-4 accent-primary"
              />
              Show pinyin
            </label>
          )}
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={prefs.speak}
              onChange={(event) => changePrefs({ speak: event.target.checked })}
              className="size-4 accent-primary"
            />
            Speak the cards
          </label>
        </div>
      </div>

      <Session
        key={`${direction}:${round}`}
        cards={cards}
        progress={progress}
        direction={direction}
        today={today}
        prefs={prefs}
        languages={languages}
        voice={voice}
        onAnswer={answer}
        onMore={() => setRound((r) => r + 1)}
        onError={setError}
      />
      {error && <p className="text-center text-sm text-red-600">{error}</p>}
    </div>
  );
}

function Session(props: {
  cards: Card[];
  progress: Progress;
  direction: CardDirection;
  today: string;
  prefs: Prefs;
  languages: LanguagePair;
  voice: VoiceChoice;
  onAnswer: (uuid: string, knew: boolean) => void;
  onMore: () => void;
  onError: (message: string | null) => void;
}) {
  const { cards, progress, direction, today, prefs, languages, voice, onAnswer, onMore, onError } = props;
  // The queue is made once, when the session starts; answers only shorten it.
  const [queue, setQueue] = useState(() => buildQueue(cards, progress, direction, today));
  const [studied, setStudied] = useState(false);
  // Cards missed in this session: they come back, but only the first
  // answer of the day counts.
  const [missed, setMissed] = useState<ReadonlySet<string>>(new Set());
  const [flipped, setFlipped] = useState(false);

  const card = cards.find((candidate) => candidate.uuid === queue[0]);
  const speech = useVoicePreview(voice, onError, card?.target);

  const flip = () => {
    if (flipped || !card) return;
    setFlipped(true);
    // Straight from the click or the key press, or Safari refuses to play.
    if (prefs.speak) speech.play();
  };

  const answer = (knew: boolean) => {
    if (!flipped || !card) return;
    speech.stop();
    if (!missed.has(card.uuid)) onAnswer(card.uuid, knew);
    const rest = queue.slice(1);
    if (!knew) {
      setMissed(new Set(missed).add(card.uuid));
      rest.splice(Math.min(RETRY_AFTER, rest.length), 0, card.uuid);
    }
    setQueue(rest);
    setStudied(true);
    setFlipped(false);
  };

  // Space or Enter shows the answer; 1 and 2 are the two answers.
  const onKey = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    // A focused control keeps Space and Enter for itself.
    const onControl = (event.target as HTMLElement).closest("button, a, input, select, textarea") !== null;
    if (!flipped && !onControl && (event.code === "Space" || event.code === "Enter")) {
      event.preventDefault();
      flip();
    } else if (flipped && event.key === "1") answer(false);
    else if (flipped && event.key === "2") answer(true);
  };
  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!card) {
    const known = cards.flatMap((each) => progress[each.uuid][direction] ?? []);
    const fresh = cards.length - known.length;
    const next = known.map((each) => each.dueOn).sort()[0];
    return <Done studied={studied} fresh={fresh} wait={next ? daysBetween(today, next) : null} onMore={onMore} />;
  }

  const front = promptSide(direction);
  const back: Side = front === "source" ? "target" : "source";
  const face = (side: Side) => (
    <Face
      text={card[side]}
      reading={prefs.pinyin ? card[`${side}2`] : ""}
      language={languages[side]}
      // Only the target side is spoken, and it can always be heard again.
      speech={side === "target" ? speech : null}
    />
  );

  return (
    <div className="flex flex-col items-center gap-5">
      <p className="text-sm text-neutral-500 tabular-nums">
        {queue.length === 1 ? "1 card left" : `${queue.length} cards left`}
        <Box progress={progress[card.uuid][direction]} missed={missed.has(card.uuid)} />
      </p>
      {/* The buttons under it do the same for the keyboard. */}
      <div
        onClick={flip}
        className={`flex min-h-72 w-full max-w-2xl flex-col items-center justify-center gap-6 rounded-2xl border border-neutral-300 px-6 py-10 text-center motion-safe:animate-rise dark:border-neutral-700 ${
          flipped ? "" : "cursor-pointer hover:border-primary-ink/60"
        }`}
        key={`${card.uuid}:${queue.length}`}
      >
        {face(front)}
        {flipped && (
          <>
            <span className="w-24 border-t border-dashed border-neutral-300 dark:border-neutral-700" />
            <div className="text-primary-ink motion-safe:animate-pop">{face(back)}</div>
          </>
        )}
      </div>
      {flipped ? (
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" className={`${button.secondary} gap-2`} onClick={() => answer(false)}>
            Didn’t know <Key>1</Key>
          </button>
          <button type="button" className={`${button.primary} gap-2`} onClick={() => answer(true)}>
            Knew it <Key>2</Key>
          </button>
        </div>
      ) : (
        <button type="button" className={`${button.primary} gap-2`} onClick={flip}>
          Show answer <Key>Space</Key>
        </button>
      )}
    </div>
  );
}

function Key({ children }: { children: string }) {
  return (
    <kbd aria-hidden className="rounded border border-current/30 px-1 font-sans text-xs opacity-70 max-sm:hidden">
      {children}
    </kbd>
  );
}

// Where the card on screen stands: new, or its box.
function Box({ progress, missed }: { progress: CardProgress | null; missed: boolean }) {
  const text = missed ? "again" : progress ? `box ${progress.box}` : "new";
  return <span className="before:mx-2 before:content-['·']">{text}</span>;
}

type Speech = ReturnType<typeof useVoicePreview>;

// One side of a card: the text, its pinyin and, on the target side, a
// button that speaks it.
function Face(props: { text: string; reading: string; language: Language; speech: Speech | null }) {
  const { text, reading, language, speech } = props;
  const chinese = language === "zh";
  const title = speech?.state === "idle" ? `Listen to the ${LANGUAGE[language].name}` : "Stop";
  return (
    <div className="flex flex-col items-center gap-2">
      <p
        lang={LANGUAGE[language].htmlLang}
        style={chinese ? { fontFamily: HANZI_FONT } : undefined}
        className={`font-semibold text-balance ${chinese ? "text-4xl" : "text-2xl"}`}
      >
        {text}
      </p>
      {reading && <p className="opacity-70">{reading}</p>}
      {speech && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            speech.toggle();
          }}
          aria-label={title}
          data-tooltip={title}
          className="mt-1 inline-flex size-9 items-center justify-center rounded-full border border-primary-ink/50 text-primary-ink hover:bg-primary-ink/10"
        >
          <PlayIcon state={speech.state} />
        </button>
      )}
    </div>
  );
}

// The end of a session, or a visit with nothing to study: when to come
// back and, while the set still has cards never seen, a way to go on.
function Done(props: { studied: boolean; fresh: number; wait: number | null; onMore: () => void }) {
  const { studied, fresh, wait, onMore } = props;
  const more = Math.min(fresh, NEW_CARDS_PER_SESSION);
  const when =
    wait === null ? "" : wait <= 0 ? "More cards are due today." : wait === 1 ? "The next cards are due tomorrow." : `The next cards are due in ${wait} days.`;
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-neutral-300 px-6 py-12 text-center dark:border-neutral-700">
      <Mascot mood={studied ? "hello" : "sleepy"} className="h-24" />
      <div className="flex flex-col gap-1">
        <p className="font-medium">{studied ? "Done for now" : "Nothing to study right now"}</p>
        {when && <p className="text-sm text-neutral-500">{when}</p>}
      </div>
      {more > 0 && (
        <button type="button" className={button.secondary} onClick={onMore}>
          {more === 1 ? "Study 1 new card" : `Study ${more} new cards`}
        </button>
      )}
    </div>
  );
}
