"use client";

import { useEffect, type ReactNode } from "react";
import { useLang, useTheme } from "@/lib/store";
import { Notice } from "./Notice";

/** Keeps the page's language, direction and theme in step with the user's choice. */
export function Preferences({ children }: { children: ReactNode }) {
  const lang = useLang();
  const theme = useTheme();

  useEffect(() => {
    if (!lang || !theme) return;
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === "ar" ? "rtl" : "ltr";
    root.dataset.theme = theme;
  }, [lang, theme]);

  // The choices are stored in the browser, so nothing can be drawn on the server.
  if (!lang) return null;
  return (
    <>
      {children}
      <Notice />
    </>
  );
}
