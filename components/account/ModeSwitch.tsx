"use client";

import { useI18n } from "@/lib/i18n";

export type Mode = "signIn" | "signUp";

/** Switches the first screen between signing in and signing up. */
export function ModeSwitch({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }) {
  const { t } = useI18n();
  return (
    <div className="grid grid-cols-2 gap-1 rounded-lg bg-sunken p-1">
      {(["signIn", "signUp"] as const).map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={m === mode}
          onClick={() => onChange(m)}
          className="min-h-11 rounded-md px-3 font-medium text-muted hover:text-ink aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-sm"
        >
          {t(m)}
        </button>
      ))}
    </div>
  );
}
