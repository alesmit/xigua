import { NO_AUDIO } from "@/lib/audio/status";
import { newSetData } from "@/lib/set-editor";
import { ALL_SETS, Breadcrumbs } from "@/components/breadcrumbs";
import { SetEditor } from "@/components/set-editor";

// New set: the set editor with nothing in it. The set is created on Save.
export default function NewSetPage() {
  return (
    <div className="flex flex-col gap-4">
      <Breadcrumbs items={[ALL_SETS, { label: "New set" }]} />
      <SetEditor uuid={null} initial={newSetData()} initialAudio={NO_AUDIO} />
    </div>
  );
}
