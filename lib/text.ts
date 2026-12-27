import type { Lang, LText } from "./types";

export const pick = (value: LText | undefined, lang: Lang): string =>
  value === undefined ? "" : typeof value === "string" ? value : value[lang];

/** Keeps both languages of a sample text when the user did not change it. */
export function keepText(original: LText | undefined, edited: string): LText {
  const text = edited.trim();
  if (original && typeof original !== "string" && (original.en === text || original.ar === text)) return original;
  return text;
}

/** Matches a search term against either language. */
export const matches = (value: LText, term: string): boolean =>
  (typeof value === "string" ? [value] : [value.en, value.ar]).some((v) => v.toLowerCase().includes(term));

export const sameText = (a: LText, b: LText): boolean => JSON.stringify(a) === JSON.stringify(b);
