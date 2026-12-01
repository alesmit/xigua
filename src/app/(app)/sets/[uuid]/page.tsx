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

// Shown while the set loads: grey bars where the editor's title and
// description fields will be, in boxes of the same heights, so the page
// does not jump when the editor arrives.
function SetDetailSkeleton() {
  return (
    <div role="status" aria-label="Loading set" className="flex flex-col gap-1 motion-safe:animate-pulse">
      <div className="flex h-10.5 items-center">
        <span className="h-6 w-64 max-w-full rounded bg-foreground/10" />
      </div>
      <div className="flex h-8.5 items-center">
        <span className="h-4 w-96 max-w-full rounded bg-foreground/10" />
      </div>
    </div>
  );
}

export default function SetPage({ params }: PageProps<"/sets/[uuid]">) {
  return (
    <div className="flex flex-col gap-6">
      <GuardedLink href="/" className="self-start text-sm text-neutral-500 hover:underline">
        ← All sets
      </GuardedLink>
      <Suspense fallback={<SetDetailSkeleton />}>
        <SetDetail params={params} />
      </Suspense>
    </div>
  );
}
