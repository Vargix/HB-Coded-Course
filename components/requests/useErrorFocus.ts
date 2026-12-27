"use client";

import { useEffect, useRef, type RefObject } from "react";

/** Moves the cursor to the first marked field after a failed attempt. */
export function useErrorFocus(attempt: number): RefObject<HTMLFormElement | null> {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (attempt) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [attempt]);
  return form;
}
