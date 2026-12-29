"use client";

import { useI18n } from "@/lib/i18n";
import type { Person } from "@/lib/types";

export function PersonButton({ person, onChoose }: { person: Person; onChoose: () => void }) {
  const { tx } = useI18n();
  return (
    <button type="button" onClick={onChoose} className="rounded-md border border-line bg-surface px-4 py-3 text-start hover:border-accent hover:bg-info-soft">
      <span className="block font-medium break-words">{tx(person.name)}</span>
      <span className="block text-sm break-all text-muted">
        <bdi>{person.email}</bdi>
      </span>
    </button>
  );
}
