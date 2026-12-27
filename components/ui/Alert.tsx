import type { ReactNode } from "react";

export function Alert({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div role="alert" className="rounded-md bg-bad-soft px-4 py-3 text-bad">
      {title && <p className="font-semibold">{title}</p>}
      <div>{children}</div>
    </div>
  );
}
