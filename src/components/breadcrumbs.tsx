import { GuardedLink } from "./unsaved-changes";

export type Crumb = { label: string; href?: string };

// The trail at the top of every page under the sets list: links to the pages
// above this one, then this page's own name as plain text. `loading` stands
// in for the crumbs that need the set, with a pulsing bar, while it loads.
export function Breadcrumbs({ items, loading = false }: { items: Crumb[]; loading?: boolean }) {
  return (
    <nav aria-label="Breadcrumb" className="min-w-0 text-sm text-muted">
      <ol className="flex h-5 items-center gap-1.5">
        {items.map((item, index) => (
          <li key={index} className={`flex items-center gap-1.5 ${item.href ? "shrink-0" : "min-w-0"}`}>
            {index > 0 && <span aria-hidden>/</span>}
            {item.href ? (
              <GuardedLink href={item.href} className="block max-w-40 truncate hover:underline sm:max-w-64">
                {item.label}
              </GuardedLink>
            ) : (
              <span aria-current="page" className="truncate text-foreground">
                {item.label}
              </span>
            )}
          </li>
        ))}
        {loading && (
          <li className="flex items-center gap-1.5">
            <span aria-hidden>/</span>
            <span className="h-3.5 w-32 rounded bg-foreground/10 motion-safe:animate-pulse" />
          </li>
        )}
      </ol>
    </nav>
  );
}

export const ALL_SETS: Crumb = { label: "All sets", href: "/" };
