"use client";

import { useSyncExternalStore } from "react";
import { createSeed } from "./seed.ts";
import type { Db, Lang } from "./types";

// Everything lives in this browser. The signed-in user is kept per tab,
// so two tabs can act as two different people.
const DB_KEY = "fo-provisioning-data-v1";
const SESSION_KEY = "fo-provisioning-user";
export const LANG_KEY = "fo-provisioning-lang";
export const THEME_KEY = "fo-provisioning-theme";

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
    media.removeEventListener("change", listener);
  };
}

let cache: { raw: string | null; db: Db } | null = null;

export function getDb(): Db {
  const raw = localStorage.getItem(DB_KEY);
  if (cache && cache.raw === raw) return cache.db;
  let db: Db | null = null;
  if (raw) {
    try {
      db = JSON.parse(raw) as Db;
    } catch {
      // Unreadable data: start again from the sample data.
    }
  }
  cache = { raw, db: db ?? createSeed() };
  return cache.db;
}

export function setDb(db: Db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
  emit();
}

export function resetDb() {
  localStorage.removeItem(DB_KEY);
  emit();
}

export function signIn(userId: string) {
  sessionStorage.setItem(SESSION_KEY, userId);
  emit();
}

export function signOut() {
  sessionStorage.removeItem(SESSION_KEY);
  emit();
}

const getSession = () => sessionStorage.getItem(SESSION_KEY);
const getLang = (): Lang => (localStorage.getItem(LANG_KEY) === "ar" ? "ar" : "en");
const getTheme = (): "light" | "dark" => {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

export function setLang(lang: Lang) {
  localStorage.setItem(LANG_KEY, lang);
  emit();
}

export function setTheme(theme: "light" | "dark") {
  localStorage.setItem(THEME_KEY, theme);
  emit();
}

// A short message shown after an action.
let notice: { id: number; text: string } | null = null;
export function notify(text: string) {
  const id = (notice?.id ?? 0) + 1;
  notice = { id, text };
  emit();
  setTimeout(() => {
    if (notice?.id === id) {
      notice = null;
      emit();
    }
  }, 5000);
}

const nothing = () => null;
export const useDb = () => useSyncExternalStore(subscribe, getDb, nothing);
export const useSessionId = () => useSyncExternalStore(subscribe, getSession, nothing);
export const useLang = () => useSyncExternalStore(subscribe, getLang, nothing);
export const useTheme = () => useSyncExternalStore(subscribe, getTheme, nothing);
export const useNotice = () => useSyncExternalStore(subscribe, () => notice, nothing);
