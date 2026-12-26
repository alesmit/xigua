import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { signOut } from "@/lib/auth/actions";
import { button } from "@/components/ui";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { GuardedLink, UnsavedChangesProvider } from "@/components/unsaved-changes";

// Shell for every signed-in page: header with the product name on the left
// and the user's name, avatar, sign-out button and theme toggle on the right.
async function UserMenu() {
  const user = await requireUser();
  const name = user.name ?? user.email;
  return (
    <div className="flex items-center gap-3">
      <span className="hidden text-sm sm:inline">{name}</span>
      {user.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- small remote avatar; no need for the image optimizer
        <img
          src={user.imageUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="size-7 rounded-full"
        />
      ) : (
        <span className="flex size-7 items-center justify-center rounded-full bg-foreground/12 text-sm font-medium">
          {name[0]?.toUpperCase()}
        </span>
      )}
      <form action={signOut}>
        <button className={button.secondary}>Sign out</button>
      </form>
      <ThemeToggle />
    </div>
  );
}

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <UnsavedChangesProvider>
      <header className="border-b border-line bg-panel">
        <div className="mx-auto flex h-11 w-full max-w-4xl items-center justify-between px-4">
          <GuardedLink href="/" className="group flex items-center gap-2 text-lg font-semibold">
            <Logo className="size-6 motion-safe:group-hover:animate-wiggle" />
            西瓜 Xigua
          </GuardedLink>
          <Suspense>
            <UserMenu />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-5">{children}</main>
    </UnsavedChangesProvider>
  );
}
