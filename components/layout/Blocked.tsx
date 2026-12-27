"use client";

import { ButtonLink } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n";
import { PageHeader } from "./PageHeader";

/** Shown when a page does not exist or the user may not open it. */
export function Blocked({ title, help }: { title: string; help?: string }) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-start gap-4">
      <PageHeader title={title} />
      {help && <p className="text-muted">{help}</p>}
      <ButtonLink href="/dashboard">{t("backToDashboard")}</ButtonLink>
    </div>
  );
}
