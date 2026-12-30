"use client";

import type { MessageKey } from "./messages/en";
import { supabase } from "./remote";

export const MIN_PASSWORD = 8;

type Problem = MessageKey | null;
type AuthError = { status?: number; code?: string };

const explain = (error: AuthError, otherwise: MessageKey): MessageKey => {
  if (error.status === 429) return "errTooManyTries";
  if (error.code === "user_already_exists" || error.code === "email_exists") return "errEmailUsed";
  if (error.code === "email_not_confirmed") return "errConfirmEmail";
  if (error.code === "weak_password") return "errWeakPassword";
  if (error.code === "email_address_invalid" || error.code === "validation_failed") return "errEmailRefused";
  return error.status ? otherwise : "errConnection";
};

/** Signs in. Returns the problem, or null when it worked. */
export async function signIn(email: string, password: string): Promise<Problem> {
  const { error } = await supabase().auth.signInWithPassword({ email, password });
  return error && explain(error, error.status === 400 ? "errWrongPassword" : "errConnection");
}

/** Creates an account and signs in. The database makes everyone a requester. */
export async function signUp(details: { name: string; email: string; department: string; password: string }): Promise<Problem> {
  const { name, department, email, password } = details;
  const { data, error } = await supabase().auth.signUp({ email, password, options: { data: { name, department } } });
  if (error) return explain(error, "errSignUp");
  // Only happens while "Confirm email" is still on in Supabase.
  return data.session ? null : "errConfirmEmail";
}

/** Checks the current password first, then sets the new one. */
export async function changePassword(email: string, current: string, next: string): Promise<{ field: "current" | "next"; problem: MessageKey } | null> {
  const wrong = await signIn(email, current);
  if (wrong) return { field: "current", problem: wrong === "errWrongPassword" ? "errCurrentPassword" : wrong };
  const { error } = await supabase().auth.updateUser({ password: next });
  if (!error) return null;
  return { field: "next", problem: error.code === "same_password" ? "errSamePassword" : explain(error, "errConnection") };
}

/** Signs out on this browser only. */
export const signOut = () => supabase().auth.signOut({ scope: "local" });
