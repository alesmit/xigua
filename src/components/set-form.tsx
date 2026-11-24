"use client";

import Link from "next/link";
import { useActionState, useLayoutEffect, useState } from "react";
import type { SetFormState } from "@/app/(app)/sets/actions";
import { button, input, label } from "./ui";

type Props = {
  action: (prev: SetFormState, formData: FormData) => Promise<SetFormState>;
  submitLabel: string;
  defaults?: { title: string; description: string };
};

// Title and description form, used to create a set and to edit one.
//
// Next keeps recently visited pages alive in the background (React Activity),
// so without this wrapper a stale "Title is required." or "Saved." message
// and half-typed input would still be there when the user comes back. The
// cleanup runs when the page is hidden and remounts the form fresh.
export function SetForm(props: Props) {
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((v) => v + 1), []);
  return <SetFormFields key={visit} {...props} />;
}

function SetFormFields({ action, submitLabel, defaults }: Props) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div>
        <label htmlFor="title" className={label}>
          Title
        </label>
        <input
          id="title"
          name="title"
          required
          maxLength={200}
          defaultValue={defaults?.title}
          className={input}
        />
      </div>
      <div>
        <label htmlFor="description" className={label}>
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          defaultValue={defaults?.description}
          className={input}
        />
      </div>
      <div className="flex items-center gap-3">
        <button disabled={pending} className={button.primary}>
          {pending ? "Saving…" : submitLabel}
        </button>
        <Link href="/sets" className={button.secondary}>
          Cancel
        </Link>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        {state.saved && !pending && <p className="text-sm text-green-600">Saved.</p>}
      </div>
    </form>
  );
}
