import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { listSetPreviews } from "@/lib/sets";
import { EmptyState } from "@/components/empty-state";
import { PlusIcon } from "@/components/icons";
import { SetList } from "@/components/set-list";
import { button } from "@/components/ui";

// The "New set" button sits in the heading row, except when there are no
// sets: then the empty state carries it instead.
function Heading({ children }: { children?: React.ReactNode }) {
  return (
    <div className="flex min-h-9.5 items-center justify-between">
      <h1 className="text-2xl font-semibold">Sets</h1>
      {children}
    </div>
  );
}

async function Sets() {
  const user = await requireUser();
  const sets = await listSetPreviews(user);

  if (sets.length === 0) {
    return (
      <>
        <Heading />
        <EmptyState title="No sets yet" description="A set is a list of sentences you listen to on repeat.">
          <Link href="/sets/new" className={`${button.primary} gap-1.5`}>
            <PlusIcon />
            Create your first set
          </Link>
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <Heading>
        <Link href="/sets/new" className={button.primary}>
          New set
        </Link>
      </Heading>
      <SetList sets={sets} />
    </>
  );
}

export default function HomePage() {
  return (
    <div className="flex flex-col gap-6">
      <Suspense
        fallback={
          <>
            <Heading />
            <p className="text-neutral-400">Loading…</p>
          </>
        }
      >
        <Sets />
      </Suspense>
    </div>
  );
}
