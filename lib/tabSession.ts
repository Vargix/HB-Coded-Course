// Keeps the sign-in in this browser tab only. A refresh keeps it, closing the tab ends it.

const SAVED_AS = "fo-provisioning-session";

/**
 * Supabase tells every tab with the same key about each sign-in and token.
 * A new key on every page load keeps tabs apart, so two people can use two tabs.
 */
export function tabSession() {
  const storageKey = `${SAVED_AS}-${Math.random().toString(36).slice(2)}`;
  const saved = (key: string) => key.replace(storageKey, SAVED_AS);
  return {
    storageKey,
    storage: {
      getItem: (key: string) => sessionStorage.getItem(saved(key)),
      setItem: (key: string, value: string) => sessionStorage.setItem(saved(key), value),
      removeItem: (key: string) => sessionStorage.removeItem(saved(key)),
    },
  };
}

/** The website used to keep the sign-in after closing the browser. Removes what is left of that. */
export function forgetOldSession() {
  for (const key of Object.keys(localStorage)) if (/^sb-.+-auth-token/.test(key)) localStorage.removeItem(key);
}
