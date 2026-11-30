import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { listSetPreviews } from "@/lib/sets";
import { SetList } from "@/components/set-list";
import { button } from "@/components/ui";

async function Sets() {
  const user = await requireUser();
  const sets = await listSetPreviews(user);

  if (sets.length === 0) {
    return <p className="text-neutral-500">No sets yet. Create your first one.</p>;
  }

  return <SetList sets={sets} />;
}

export default function SetsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Sets</h1>
        <Link href="/sets/new" className={button.primary}>
          New set
        </Link>
      </div>
      <Suspense fallback={<p className="text-neutral-400">Loading…</p>}>
        <Sets />
      </Suspense>
    </div>
  );
}
