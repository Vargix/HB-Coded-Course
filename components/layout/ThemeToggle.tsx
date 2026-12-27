"use client";

import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useI18n } from "@/lib/i18n";
import { setTheme, useTheme } from "@/lib/store";

export function ThemeToggle() {
  const { t } = useI18n();
  const dark = useTheme() === "dark";
  const label = t(dark ? "themeLight" : "themeDark");
  return (
    <Button variant="quiet" className="w-11 px-0!" aria-label={label} title={label} onClick={() => setTheme(dark ? "light" : "dark")}>
      <Icon name={dark ? "sun" : "moon"} />
    </Button>
  );
}
