"use client";

import { useMemo } from "react";
import { ar } from "./messages/ar";
import { en, type MessageKey } from "./messages/en";
import { useLang } from "./store";
import { pick } from "./text";
import type { LText } from "./types";

/** Keeps codes such as FO-00001 and file names readable inside Arabic text. */
const isolate = (value: string | number) => `\u2068${value}\u2069`;

export function useI18n() {
  const lang = useLang() ?? "en";
  return useMemo(() => {
    const messages: Record<MessageKey, string> = lang === "ar" ? ar : en;
    const locale = lang === "ar" ? "ar-KW-u-nu-latn" : "en-GB";
    const day = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
    const time = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
    const clock = new Intl.DateTimeFormat(locale, { timeStyle: "short", timeZone: "UTC" });
    return {
      lang,
      t: (key: MessageKey, values: Record<string, string | number> = {}) =>
        messages[key].replace(/\{(\w+)\}/g, (_, name: string) => isolate(values[name] ?? "")),
      tx: (value: LText | undefined) => pick(value, lang),
      formatDate: (iso: string) => (iso ? day.format(new Date(iso.length === 10 ? `${iso}T00:00` : iso)) : ""),
      /** Shows a time such as "05:16" as it is, whatever the computer's time zone. */
      formatClock: (time: string) => clock.format(new Date(`2000-01-01T${time}:00Z`)),
      formatDateTime: (iso: string) => time.format(new Date(iso)),
    };
  }, [lang]);
}
