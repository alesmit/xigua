import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { readLastAccount } from "@/lib/auth/last-account";
import { Mascot } from "@/components/mascot";

const ERRORS: Record<string, string> = {
  not_allowed: "This Google account is not allowed to use Xigua.",
  failed: "Sign-in did not complete. Please try again.",
};

const BUTTON =
  "w-full rounded-lg bg-primary px-4 py-2.5 font-medium text-primary-foreground hover:bg-primary-hover transition-transform motion-safe:active:scale-95";

// Plain links on purpose: the target is a route handler that redirects to Google.
function GoogleButton() {
  return (
    <a href="/api/auth/google" className={BUTTON}>
      Continue with Google
    </a>
  );
}

// Sends already signed-in users home, offers the account that signed in here
// last (if any) and shows any sign-in error.
async function Actions({ searchParams }: { searchParams: PageProps<"/sign-in">["searchParams"] }) {
  if (await getCurrentUser()) redirect("/");
  const lastAccount = await readLastAccount();
  const { error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : undefined;
  return (
    <>
      {lastAccount ? (
        <div className="flex w-full flex-col items-center gap-3">
          <a href="/api/auth/google" className={BUTTON}>
            Continue as {lastAccount.name ?? lastAccount.email}
            {lastAccount.name && (
              <span className="block truncate text-sm font-normal opacity-80">
                {lastAccount.email}
              </span>
            )}
          </a>
          <a
            href="/api/auth/google?choose=1"
            className="text-sm text-neutral-500 underline-offset-4 hover:underline"
          >
            Sign in with another account
          </a>
        </div>
      ) : (
        <GoogleButton />
      )}
      {message && <p className="text-sm text-red-600">{message}</p>}
    </>
  );
}

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="motion-safe:animate-rise flex w-full max-w-sm flex-col items-center gap-6 rounded-2xl border border-neutral-200 p-8 text-center shadow-sm dark:border-neutral-800">
        <div>
          <Mascot mood="hello" className="mx-auto mb-4 h-32" />
          <h1 className="text-3xl font-semibold">西瓜 Xigua</h1>
          <p className="mt-2 text-neutral-500">Learn languages by listening.</p>
        </div>
        <Suspense fallback={<GoogleButton />}>
          <Actions searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
