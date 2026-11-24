import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { signOut } from "@/lib/auth/actions";

// Placeholder home page until the sets page exists (see docs/pages.md).
async function Account() {
  const user = await requireUser();
  return (
    <>
      <p>
        Signed in as <span className="font-medium">{user.name ?? user.email}</span>
      </p>
      <form action={signOut}>
        <button className="rounded-lg border border-neutral-300 px-4 py-2 text-sm hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900">
          Sign out
        </button>
      </form>
    </>
  );
}

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4">
      <h1 className="text-4xl font-semibold">西瓜 Xigua</h1>
      <Suspense fallback={<p className="text-neutral-400">Loading…</p>}>
        <Account />
      </Suspense>
    </main>
  );
}
