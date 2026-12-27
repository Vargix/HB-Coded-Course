import type { ReactNode } from "react";

/** A titled section. Use flush for tables that touch the edges. */
export function Panel({ title, action, flush, children }: { title?: string; action?: ReactNode; flush?: boolean; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-surface">
      {title && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 md:px-5">
          <h2 className="text-lg font-semibold">{title}</h2>
          {action}
        </div>
      )}
      <div className={flush ? "" : `px-4 pb-5 md:px-5 ${title ? "pt-1" : "pt-5"}`}>{children}</div>
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="border-t border-line px-5 py-8 text-center text-muted">{children}</p>;
}
