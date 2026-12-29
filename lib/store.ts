"use client";

import { useSyncExternalStore } from "react";
import type { Lang } from "./types";

// Choices kept in this browser. Requests and users are in remote.ts.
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
export const useLang = () => useSyncExternalStore(subscribe, getLang, nothing);
export const useTheme = () => useSyncExternalStore(subscribe, getTheme, nothing);
export const useNotice = () => useSyncExternalStore(subscribe, () => notice, nothing);
