"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n";

/** The page heading. It also sets the browser tab title. */
export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <title>{`${title.replace(/[\u2068\u2069]/g, "")} | ${t("appName")}`}</title>
      <h1 className="text-2xl font-semibold">{title}</h1>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
