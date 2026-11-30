import { NO_AUDIO } from "@/lib/audio/status";
import { newSetData } from "@/lib/set-editor";
import { SetEditor } from "@/components/set-editor";
import { GuardedLink } from "@/components/unsaved-changes";

// New set: the set editor with nothing in it. The set is created on Save.
export default function NewSetPage() {
  return (
    <div className="flex flex-col gap-6">
      <GuardedLink href="/" className="self-start text-sm text-neutral-500 hover:underline">
        ← All sets
      </GuardedLink>
      <SetEditor uuid={null} initial={newSetData()} initialAudio={NO_AUDIO} />
    </div>
  );
}
