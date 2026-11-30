import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Logo } from "@/components/logo";

const ERRORS: Record<string, string> = {
  not_allowed: "This Google account is not allowed to use Xigua.",
  failed: "Sign-in did not complete. Please try again.",
};

// Sends already signed-in users home and shows any sign-in error.
async function Status({ searchParams }: { searchParams: PageProps<"/sign-in">["searchParams"] }) {
  if (await getCurrentUser()) redirect("/");
  const { error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : undefined;
  return message ? <p className="text-sm text-red-600">{message}</p> : null;
}

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="flex w-full max-w-sm flex-col items-center gap-6 rounded-2xl border border-neutral-200 p-8 text-center shadow-sm dark:border-neutral-800">
        <div>
          <h1 className="flex items-center justify-center gap-2.5 text-3xl font-semibold">
            <Logo className="size-9" />
            西瓜 Xigua
          </h1>
          <p className="mt-2 text-neutral-500">Learn Chinese by listening.</p>
        </div>
        {/* A plain link on purpose: this is a route handler that redirects to Google. */}
        <a
          href="/api/auth/google"
          className="w-full rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground hover:bg-primary-hover"
        >
          Continue with Google
        </a>
        <Suspense>
          <Status searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
