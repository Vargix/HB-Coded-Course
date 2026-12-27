"use client";

import { createContext, useContext } from "react";
import { useDb, useSessionId } from "./store";
import type { Db, User } from "./types";

export const SessionContext = createContext<{ me: User; db: Db } | null>(null);

/** The signed-in user and the data. Only for screens inside the app shell. */
export function useApp() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useApp must be used inside AppShell");
  return value;
}

/** The signed-in user, or null. Inactive users count as signed out. */
export function useSessionUser(): User | null {
  const db = useDb();
  const id = useSessionId();
  return db?.users.find((u) => u.id === id && u.active) ?? null;
}
