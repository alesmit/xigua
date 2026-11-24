import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { getSet } from "@/lib/sets";
import { DeleteSetButton } from "@/components/delete-set-button";
import { SetForm } from "@/components/set-form";
import { updateSet } from "../actions";

// Set detail page. Step 3: edit title/description and delete.
// Step 4 adds the sentences and the pause/voice settings here.
async function SetDetail({ params }: { params: PageProps<"/sets/[uuid]">["params"] }) {
  const { uuid } = await params;
  const user = await requireUser();
  const set = await getSet(user, uuid);
  if (!set) notFound();

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">{set.title}</h1>
        <DeleteSetButton uuid={set.uuid} title={set.title} />
      </div>
      <SetForm
        action={updateSet.bind(null, set.uuid)}
        submitLabel="Save"
        defaults={{ title: set.title, description: set.description }}
      />
    </>
  );
}

export default function SetPage({ params }: PageProps<"/sets/[uuid]">) {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <Link href="/sets" className="text-sm text-neutral-500 hover:underline">
        ← All sets
      </Link>
      <Suspense fallback={<p className="text-neutral-400">Loading…</p>}>
        <SetDetail params={params} />
      </Suspense>
    </div>
  );
}
