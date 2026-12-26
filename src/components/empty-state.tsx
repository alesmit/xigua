import { Mascot } from "./mascot";

// The block shown where a list would be when it has nothing in it yet: a
// dozing mascot, a short explanation and one action (passed as children) to add the first item.
export function EmptyState({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex w-full flex-col items-center gap-4 rounded-lg border border-dashed border-line px-6 py-8 text-center">
      <Mascot mood="sleepy" className="h-24" />
      <div className="flex flex-col gap-1">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted">{description}</p>
      </div>
      {children}
    </div>
  );
}
