import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { getAudioState, getEditorData, getSet } from "@/lib/sets";
import { SetEditor } from "@/components/set-editor";
import { GuardedLink } from "@/components/unsaved-changes";

// Set page: loads the set and hands it to the client-side editor.
async function SetDetail({ params }: { params: PageProps<"/sets/[uuid]">["params"] }) {
  const { uuid } = await params;
  const user = await requireUser();
  const set = await getSet(user, uuid);
  if (!set) notFound();

  return <SetEditor uuid={set.uuid} initial={await getEditorData(set)} initialAudio={await getAudioState(set)} />;
}

export default function SetPage({ params }: PageProps<"/sets/[uuid]">) {
  return (
    <div className="flex flex-col gap-6">
      <GuardedLink href="/sets" className="self-start text-sm text-neutral-500 hover:underline">
        ← All sets
      </GuardedLink>
      <Suspense fallback={<p className="text-neutral-400">Loading…</p>}>
        <SetDetail params={params} />
      </Suspense>
    </div>
  );
}
