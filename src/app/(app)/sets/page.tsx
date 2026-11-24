import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { listSets } from "@/lib/sets";
import { DeleteSetButton } from "@/components/delete-set-button";
import { LocalDate } from "@/components/local-date";
import { button } from "@/components/ui";

async function SetsTable() {
  const user = await requireUser();
  const sets = await listSets(user);

  if (sets.length === 0) {
    return <p className="text-neutral-500">No sets yet. Create your first one.</p>;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800">
      <table className="w-full text-left text-sm">
        <thead className="bg-neutral-50 text-neutral-500 dark:bg-neutral-900">
          <tr>
            <th className="px-4 py-3 font-medium">Title</th>
            <th className="px-4 py-3 font-medium">Last updated</th>
            <th className="px-4 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
          {sets.map((set) => (
            <tr key={set.uuid}>
              <td className="px-4 py-3">
                <Link href={`/sets/${set.uuid}`} className="font-medium hover:underline">
                  {set.title}
                </Link>
              </td>
              <td className="px-4 py-3 text-neutral-500">
                <LocalDate iso={set.updatedAt.toISOString()} />
              </td>
              <td className="px-4 py-1.5 text-right">
                <DeleteSetButton uuid={set.uuid} title={set.title} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function SetsPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Sets</h1>
        <Link href="/sets/new" className={button.primary}>
          New set
        </Link>
      </div>
      <Suspense fallback={<p className="text-neutral-400">Loading…</p>}>
        <SetsTable />
      </Suspense>
    </div>
  );
}
