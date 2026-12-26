import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { listCards } from "@/lib/card-data";
import { getSet, languagesOf } from "@/lib/sets";
import { voicesOf } from "@/lib/set-voices";
import { ALL_SETS, Breadcrumbs } from "@/components/breadcrumbs";
import { Flashcards } from "@/components/flashcards";

// Cards page: the set's sentences as flashcards, in either direction. Where
// each card stands is stored, so the ones answered wrong come back sooner.
async function CardsDetail({ params }: { params: PageProps<"/sets/[uuid]/cards">["params"] }) {
  const { uuid } = await params;
  const user = await requireUser();
  const set = await getSet(user, uuid);
  if (!set) notFound();
  const cards = await listCards(set.id);

  return (
    <>
      <Breadcrumbs items={[ALL_SETS, { label: set.title, href: `/sets/${set.uuid}` }, { label: "Flashcards" }]} />
      <h1 className="text-xl font-semibold">{set.title}</h1>
      {cards.length > 0 ? (
        <Flashcards cards={cards} languages={languagesOf(set)} voice={voicesOf(set).targets[0]} />
      ) : (
        <p className="text-muted">This set has no sentence with both texts yet. Open the set to add some.</p>
      )}
    </>
  );
}

function CardsSkeleton() {
  return (
    <>
      <Breadcrumbs items={[ALL_SETS]} loading />
      <div role="status" aria-label="Loading cards" className="flex flex-col gap-2 motion-safe:animate-pulse">
        <span className="h-7 w-64 max-w-full rounded bg-foreground/10" />
      </div>
    </>
  );
}

export default function CardsPage({ params }: PageProps<"/sets/[uuid]/cards">) {
  return (
    <div className="flex flex-col gap-4">
      <Suspense fallback={<CardsSkeleton />}>
        <CardsDetail params={params} />
      </Suspense>
    </div>
  );
}
