"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { LanguageToggle } from "./LanguageToggle";
import { ThemeToggle } from "./ThemeToggle";

/** The frame for screens shown before someone is signed in. */
export function PublicPage({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 py-6 md:py-12">
      <div className="flex items-center justify-between gap-3">
        <p className="text-lg font-semibold text-accent">{t("appName")}</p>
        <div className="flex">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </div>
      {children}
    </main>
  );
}
