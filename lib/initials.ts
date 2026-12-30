/** The first letter of the first and of the last name. */
export function initials(name: string): string {
  const letters = name.split(/\s+/).flatMap((word) => /[\p{L}\p{N}]/u.exec(word)?.[0] ?? []);
  const shown = letters.length > 1 ? [letters[0], letters[letters.length - 1]] : letters;
  // The hidden character keeps Arabic letters from joining into one word.
  return shown.join("\u200c").toUpperCase();
}
