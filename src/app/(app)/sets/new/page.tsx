import { SetForm } from "@/components/set-form";
import { createSet } from "../actions";

export default function NewSetPage() {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <h1 className="text-2xl font-semibold">New set</h1>
      <SetForm action={createSet} submitLabel="Create set" />
    </div>
  );
}
