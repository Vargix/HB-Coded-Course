"use client";

import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n";
import { setLang } from "@/lib/store";

export function LanguageToggle() {
  const { t, lang } = useI18n();
  const other = lang === "ar" ? "en" : "ar";
  return (
    <Button variant="quiet" className="px-3!" lang={other} onClick={() => setLang(other)}>
      {t("switchLang")}
    </Button>
  );
}
