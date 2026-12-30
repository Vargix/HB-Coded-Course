"use client";

import { Avatar } from "@/components/ui/Avatar";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/session";
import type { LText } from "@/lib/types";

/** A person's small round picture and name. Use name when it was written differently, such as on a request. */
export function Person({ id, name, strong }: { id?: string; name?: LText; strong?: boolean }) {
  const { tx } = useI18n();
  const { db } = useApp();
  const user = db.users.find((u) => u.id === id);
  const shown = tx(name ?? user?.name);
  if (!shown) return null;
  return (
    <span className="inline-flex max-w-full min-w-0 items-center align-middle gap-2">
      <Avatar user={user} name={shown} />
      <span className={`min-w-0 break-words ${strong ? "font-medium" : ""}`}>{shown}</span>
    </span>
  );
}
