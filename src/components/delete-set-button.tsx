"use client";

import { useRef, useTransition } from "react";
import { deleteSet } from "@/app/(app)/sets/actions";
import { button } from "./ui";

// Delete button with a confirmation dialog (native <dialog>).
export function DeleteSetButton({ uuid, title }: { uuid: string; title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <button type="button" className={button.dangerGhost} onClick={() => dialog.current?.showModal()}>
        Delete
      </button>
      <dialog
        ref={dialog}
        className="m-auto w-full max-w-sm rounded-2xl border border-neutral-200 bg-background p-6 text-foreground backdrop:bg-black/40 dark:border-neutral-800"
      >
        <h2 className="text-lg font-semibold">Delete this set?</h2>
        <p className="mt-2 text-sm text-neutral-500">
          “{title}” and all of its sentences will be permanently deleted.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className={button.secondary} onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button
            type="button"
            disabled={pending}
            className={button.danger}
            onClick={() => startTransition(() => deleteSet(uuid))}
          >
            {pending ? "Deleting…" : "Delete"}
          </button>
        </div>
      </dialog>
    </>
  );
}
