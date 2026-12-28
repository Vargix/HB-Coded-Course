import { test } from "node:test";
import assert from "node:assert/strict";
import { isUsableDate, prayerUrl, readPrayerDay } from "../lib/prayer-times.ts";

test("the address follows the selected date", () => {
  assert.equal(prayerUrl("2026-12-27"), "https://api.aladhan.com/v1/timingsByCity/27-12-2026?city=Kuwait&country=Kuwait&method=9");
  assert.match(prayerUrl("2027-03-05"), /\/05-03-2027\?/);
});

test("empty and half-typed dates are skipped", () => {
  assert.equal(isUsableDate(""), false);
  assert.equal(isUsableDate("0002-01-10"), false);
  assert.equal(isUsableDate("2027-01-10"), true);
});

test("an answer is read, and a broken one is refused", () => {
  const timings = { Fajr: "05:16 (+03)", Sunrise: "06:41", Dhuhr: "11:49", Asr: "14:38", Maghrib: "16:57", Isha: "18:20" };
  const hijri = { day: "08", month: { en: "Rajab", ar: "رجب" }, year: "1448" };
  const day = readPrayerDay({ data: { timings, date: { hijri } } });
  assert.equal(day.times.Fajr, "05:16");
  assert.equal(day.hijri.day, "8");
  assert.throws(() => readPrayerDay({ data: { timings: {}, date: { hijri } } }));
  assert.throws(() => readPrayerDay({}));
});
