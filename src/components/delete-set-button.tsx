"use client";

import { useRef, useTransition } from "react";
import { deleteSet } from "@/app/(app)/sets/actions";
import { button } from "./ui";

const iconClass =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-neutral-500 hover:bg-red-100 hover:text-red-700 dark:text-neutral-400 dark:hover:bg-red-950 dark:hover:text-red-500";

function BinIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-4.5"
    >
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3" />
    </svg>
  );
}

// Bin icon that opens a confirmation dialog (native <dialog>). Used in the
// sets list, the only place a set can be deleted.
export function DeleteSetButton({ uuid, title }: { uuid: string; title: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <button
        type="button"
        className={iconClass}
        aria-label={`Delete “${title}”`}
        data-tooltip="Delete set"
        onClick={() => dialog.current?.showModal()}
      >
        <BinIcon />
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
