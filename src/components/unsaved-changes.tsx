"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { button } from "./ui";

// Guards against losing unsaved edits.
//
// A page calls useUnsavedChanges(dirty). While dirty:
// - in-app links rendered with <GuardedLink> open a confirmation dialog;
// - reloading, closing the tab or typing a new address triggers the
//   browser's own "leave site?" prompt.
// Not covered: the browser's Back/Forward buttons (the App Router gives no
// reliable way to cancel those).

type Guard = {
  setDirty: (dirty: boolean) => void;
  isDirty: () => boolean;
  askToLeave: (href: string) => void;
};

const GuardContext = createContext<Guard | null>(null);

export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const dirty = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (dirty.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, []);

  const guard = useMemo<Guard>(
    () => ({
      setDirty: (value) => {
        dirty.current = value;
      },
      isDirty: () => dirty.current,
      askToLeave: (href) => {
        setPendingHref(href);
        dialog.current?.showModal();
      },
    }),
    [],
  );

  const leave = () => {
    dirty.current = false;
    dialog.current?.close();
    if (pendingHref) router.push(pendingHref);
  };

  return (
    <GuardContext value={guard}>
      {children}
      <dialog
        ref={dialog}
        className="m-auto w-full max-w-sm rounded-2xl border border-neutral-200 bg-background p-6 text-foreground backdrop:bg-black/40 dark:border-neutral-800"
      >
        <h2 className="text-lg font-semibold">Leave without saving?</h2>
        <p className="mt-2 text-sm text-neutral-500">Your unsaved changes will be lost.</p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className={button.secondary} onClick={() => dialog.current?.close()}>
            Stay
          </button>
          <button type="button" className={button.danger} onClick={leave}>
            Leave
          </button>
        </div>
      </dialog>
    </GuardContext>
  );
}

function useGuard(): Guard {
  const guard = use(GuardContext);
  if (!guard) throw new Error("UnsavedChangesProvider is missing");
  return guard;
}

// Tell the guard whether the current page has unsaved edits.
export function useUnsavedChanges(dirty: boolean) {
  const guard = useGuard();
  useEffect(() => {
    guard.setDirty(dirty);
    return () => guard.setDirty(false);
  }, [guard, dirty]);
}

// Use instead of next/link for every in-app link a user could click while
// editing (shell header, back links).
export function GuardedLink({ href, ...props }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const guard = useGuard();
  const onNavigate = useCallback(
    (event: { preventDefault: () => void }) => {
      if (!guard.isDirty()) return;
      event.preventDefault();
      guard.askToLeave(href);
    },
    [guard, href],
  );
  return <Link href={href} onNavigate={onNavigate} {...props} />;
}
