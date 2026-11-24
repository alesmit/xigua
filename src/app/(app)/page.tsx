import Link from "next/link";
import { button } from "@/components/ui";

// Root page. A dashboard is planned here later (owner's decision); for now
// it only links to the sets page. The shell's header enforces sign-in.
export default function Home() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-semibold">Welcome to Xigua</h1>
      <p className="text-neutral-500">A dashboard will live here one day.</p>
      <Link href="/sets" className={button.primary}>
        Go to your sets
      </Link>
    </div>
  );
}
