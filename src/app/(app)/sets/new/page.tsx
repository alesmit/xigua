import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { NO_AUDIO } from "@/lib/audio/status";
import { newSetData } from "@/lib/set-editor";
import { ALL_SETS, Breadcrumbs } from "@/components/breadcrumbs";
import { SetEditor } from "@/components/set-editor";

const CRUMBS = [ALL_SETS, { label: "New set" }];

// The empty editor loads nothing, but it still waits for the sign-in check
// so a signed-out visitor is never sent it.
async function NewSet() {
  await requireUser();
  return (
    <>
      <Breadcrumbs items={CRUMBS} />
      <SetEditor uuid={null} initial={newSetData()} initialAudio={NO_AUDIO} />
    </>
  );
}

// New set: the set editor with nothing in it. The set is created on Save.
export default function NewSetPage() {
  return (
    <div className="flex flex-col gap-4">
      <Suspense fallback={<Breadcrumbs items={CRUMBS} />}>
        <NewSet />
      </Suspense>
    </div>
  );
}
