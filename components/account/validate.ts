import { MIN_PASSWORD } from "@/lib/auth";
import type { MessageKey } from "@/lib/messages/en";

export type Errors<T> = Partial<Record<keyof T | "form", MessageKey>>;

/** Marks every empty field. */
export function findEmpty<T extends Record<string, string>>(values: T): Errors<T> {
  const errors: Errors<T> = {};
  for (const key of Object.keys(values) as (keyof T)[]) if (!values[key].trim()) errors[key] = "errRequired";
  return errors;
}

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

export function passwordProblem(password: string): MessageKey | undefined {
  return password.length < MIN_PASSWORD ? "errShortPassword" : undefined;
}
