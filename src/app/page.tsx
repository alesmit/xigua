import { Suspense } from "react";
import { connection } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";

// Placeholder page: proves the app and the database are connected.
// Replaced when the real pages arrive (see docs/pages.md).
async function DbStatus() {
  await connection();
  let ok = true;
  try {
    await db.execute(sql`select 1`);
  } catch {
    ok = false;
  }
  return (
    <p className={ok ? "text-green-600" : "text-red-600"}>
      Database: {ok ? "connected" : "unreachable"}
    </p>
  );
}

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3">
      <h1 className="text-4xl font-semibold">西瓜 Xigua</h1>
      <p className="text-neutral-500">Learn Chinese by listening.</p>
      <Suspense fallback={<p className="text-neutral-400">Database: checking…</p>}>
        <DbStatus />
      </Suspense>
    </main>
  );
}
