"use client";

import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n";
import { retry } from "@/lib/remote";

/** Shown while the data loads, or when it could not be loaded. */
export function ConnectionState({ failed }: { failed: boolean }) {
  const { t } = useI18n();
  if (!failed) return <p className="p-8 text-center text-muted">{t("loading")}</p>;
  return (
    <div role="alert" className="flex flex-col items-center gap-4 p-8 text-center">
      <p>{t("errConnection")}</p>
      <Button onClick={retry}>{t("tryAgain")}</Button>
    </div>
  );
}
