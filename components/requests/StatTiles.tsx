"use client";

import { useI18n } from "@/lib/i18n";
import type { MessageKey } from "@/lib/messages/en";

export type TileKey = "awaiting" | "progress" | "returned" | "closed";

const tiles: { key: TileKey; label: MessageKey; tone: string }[] = [
  { key: "awaiting", label: "tileAwaiting", tone: "bg-warn-soft text-warn" },
  { key: "progress", label: "tileProgress", tone: "bg-info-soft text-info" },
  { key: "returned", label: "tileReturned", tone: "bg-bad-soft text-bad" },
  { key: "closed", label: "tileClosed", tone: "bg-ok-soft text-ok" },
];

/** Counts that also filter the list below them. */
export function StatTiles({ counts, selected, onSelect }: { counts: Record<TileKey, number>; selected: TileKey | null; onSelect: (key: TileKey | null) => void }) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map(({ key, label, tone }) => (
        <button
          key={key}
          type="button"
          aria-pressed={selected === key}
          onClick={() => onSelect(selected === key ? null : key)}
          className={`flex flex-col rounded-lg border-2 border-transparent px-4 py-3 text-start hover:border-current aria-pressed:border-current ${tone}`}
        >
          <span className="text-3xl font-semibold tabular-nums">{counts[key]}</span>
          <span className="font-medium">{t(label)}</span>
        </button>
      ))}
    </div>
  );
}
