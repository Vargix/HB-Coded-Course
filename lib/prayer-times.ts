"use client";

import { useCallback, useEffect, useState } from "react";

const API = "https://api.aladhan.com/v1/timingsByCity";

export const prayerNames = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type PrayerName = (typeof prayerNames)[number];

export type PrayerDay = {
  /** 24-hour times in Kuwait, such as "05:16". */
  times: Record<PrayerName, string>;
  hijri: { day: string; month: { en: string; ar: string }; year: string };
};

export type PrayerState = { status: "loading" | "error" } | { status: "ready"; day: PrayerDay };

/** False while a year is still being typed, such as 0002. */
export const isUsableDate = (date: string) => /^(19|20|21)\d\d-\d\d-\d\d$/.test(date);

/** The selector gives 2026-12-27. The API needs 27-12-2026. */
export function prayerUrl(date: string): string {
  const [year, month, day] = date.split("-");
  return `${API}/${day}-${month}-${year}?city=Kuwait&country=Kuwait&method=9`;
}

export function readPrayerDay(body: unknown): PrayerDay {
  const { timings, date } = (body as { data: { timings: Record<string, string>; date: { hijri: PrayerDay["hijri"] } } }).data;
  const times = {} as PrayerDay["times"];
  for (const name of prayerNames) {
    const time = /^\d\d:\d\d/.exec(timings[name])?.[0];
    if (!time) throw new Error(`No time for ${name}`);
    times[name] = time;
  }
  const { day, month, year } = date.hijri;
  if (!day || !month.en || !month.ar || !year) throw new Error("No Hijri date");
  return { times, hijri: { day: String(Number(day)), month: { en: month.en, ar: month.ar }, year } };
}

const cache = new Map<string, PrayerDay>();

/** Prayer times and the Hijri date for one day. It follows the date it is given. */
export function usePrayerDay(date: string): { state: PrayerState; retry: () => void } {
  const [answer, setAnswer] = useState<{ date: string; day: PrayerDay | null } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (cache.has(date)) return;
    const stop = new AbortController();
    // A short wait, so typing a date does not send a request for every key.
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(prayerUrl(date), { signal: AbortSignal.any([stop.signal, AbortSignal.timeout(10_000)]) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const day = readPrayerDay(await res.json());
        cache.set(date, day);
        if (!stop.signal.aborted) setAnswer({ date, day });
      } catch {
        if (!stop.signal.aborted) setAnswer({ date, day: null });
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [date, attempt]);

  const retry = useCallback(() => {
    setAnswer(null);
    setAttempt((n) => n + 1);
  }, []);

  const day = cache.get(date) ?? (answer?.date === date ? answer.day : undefined);
  return { state: day ? { status: "ready", day } : { status: day === null ? "error" : "loading" }, retry };
}
