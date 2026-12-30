"use client";

import { createContext, useContext } from "react";
import type { AppData, User } from "./types";

export const SessionContext = createContext<{ me: User; db: AppData } | null>(null);

/** The signed-in user and the data. Only for screens inside the app shell. */
export function useApp() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useApp must be used inside AppShell");
  return value;
}
