"use client";

import type { MessageKey } from "./messages/en";
import { supabase } from "./remote";

/** Signs in. Returns the problem, or null when it worked. */
export async function signIn(email: string, password: string): Promise<MessageKey | null> {
  const { error } = await supabase().auth.signInWithPassword({ email, password });
  if (!error) return null;
  if (error.status === 429) return "errTooManyTries";
  return error.status === 400 ? "errWrongPassword" : "errConnection";
}

/** Signs out on this browser only. */
export const signOut = () => void supabase().auth.signOut({ scope: "local" });
