import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { buildPlan, planTimeline } from "@/lib/audio/plan";
import { LANGUAGE } from "@/lib/languages";
import { toPinyin } from "@/lib/pinyin";
import { getSet, languagesOf } from "@/lib/sets";
import { Player, type PlayerLine } from "@/components/player";

// Player page: the set's audio with its sentences, which follow the sound.
// It plays only a file that matches the saved set, like the download.
async function PlayDetail({ params }: { params: PageProps<"/sets/[uuid]/play">["params"] }) {
  const { uuid } = await params;
  const user = await requireUser();
  const set = await getSet(user, uuid);
  if (!set) notFound();

  const languages = languagesOf(set);
  const plan = await buildPlan(set);
  const current = set.audioStatus === "ready" && set.audioFingerprint === plan.fingerprint;
  const timeline = current ? await planTimeline(plan) : null;

  // A side whose language has a reading (pinyin) gets it as a second line.
  const reading = (side: "source" | "target", text: string) => (LANGUAGE[languages[side]].reading ? toPinyin(text) : "");
  const lines: PlayerLine[] = (timeline?.lines ?? []).map((line) => ({
    ...line,
    source2: reading("source", line.source),
    target2: reading("target", line.target),
  }));

  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold">{set.title}</h1>
        <p className="mt-1 text-sm text-neutral-500">
          {LANGUAGE[languages.source].name} <span aria-hidden>→</span> {LANGUAGE[languages.target].name}
        </p>
      </div>
      {timeline ? (
        <Player
          // A new file is a new player: it starts again from the beginning.
          key={plan.fingerprint}
          src={`/api/sets/${set.uuid}/audio`}
          lines={lines}
          durationMs={timeline.durationMs}
          languages={languages}
        />
      ) : (
        <p className="text-neutral-500">
          {set.audioStatus === "generating"
            ? "The audio is being generated. Come back when it is ready."
            : "This set has no audio that matches its sentences yet. Open the set to make it."}
        </p>
      )}
    </>
  );
}

function PlaySkeleton() {
  return (
    <div role="status" aria-label="Loading player" className="flex flex-col gap-2 motion-safe:animate-pulse">
      <span className="h-7 w-64 max-w-full rounded bg-foreground/10" />
      <span className="h-4 w-36 rounded bg-foreground/10" />
    </div>
  );
}

export default function PlayPage({ params }: PageProps<"/sets/[uuid]/play">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<span className="h-5" />}>
        <BackLink params={params} />
      </Suspense>
      <Suspense fallback={<PlaySkeleton />}>
        <PlayDetail params={params} />
      </Suspense>
    </div>
  );
}

async function BackLink({ params }: { params: PageProps<"/sets/[uuid]/play">["params"] }) {
  const { uuid } = await params;
  return (
    <Link href={`/sets/${uuid}`} className="self-start text-sm text-neutral-500 hover:underline">
      ← Back to the set
    </Link>
  );
}
