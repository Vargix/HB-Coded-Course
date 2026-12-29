"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import type { MessageKey } from "./messages/en";
import type { AppData } from "./types";

// Requests and users live in Supabase. This file keeps a copy of what the
// signed-in person may see, and loads it again after every change.

type Remote = { status: "loading" | "signedOut" | "noAccess" | "failed"; data?: undefined } | { status: "ready"; data: AppData };

let remote: Remote = { status: "loading" };
let accountId: string | null = null;
let latestLoad = 0;
const listeners = new Set<() => void>();

function set(next: Remote) {
  remote = next;
  listeners.forEach((l) => l());
}

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "", {
    auth: { detectSessionInUrl: false },
  });
  return client;
}

/** The website leaves empty values out, the database sends them as null. */
function withoutNulls<T>(value: T): T {
  if (Array.isArray(value)) return value.map(withoutNulls) as T;
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).flatMap(([k, v]) => (v === null ? [] : [[k, withoutNulls(v)]]))) as T;
}

/** Loads everything again. What is on screen stays there until the new data arrives. */
export async function reload(): Promise<void> {
  const mine = ++latestLoad;
  const { data, error } = await supabase().rpc("get_app_data");
  if (mine !== latestLoad || !accountId) return;
  if (error) {
    if (remote.status !== "ready") set({ status: "failed" });
    return;
  }
  if (!data) return set({ status: "noAccess" });
  // The made-up person was made inactive: go back to the tester's own account.
  if (!data.meId && data.actingAs && !(await call("act_as", { p_user: null })).problem) return;
  set(data.meId ? { status: "ready", data: withoutNulls(data) as AppData } : { status: "noAccess" });
}

/** Asks the database to change something, then loads the result. */
export async function call<T = unknown>(name: string, args: Record<string, unknown>): Promise<{ data?: T; problem?: MessageKey }> {
  const { data, error } = await supabase().rpc(name, args);
  if (error && error.message !== "not_allowed") return { problem: "saveFailed" };
  await reload();
  return error ? { problem: "notAllowedNow" } : { data: data as T };
}

export function retry() {
  set({ status: "loading" });
  void reload();
}

let started = false;
function start() {
  if (started) return;
  started = true;
  supabase().auth.onAuthStateChange((_event, session) => {
    const next = session?.user.id ?? null;
    if (next === accountId && remote.status !== "loading") return;
    accountId = next;
    latestLoad++;
    set({ status: next ? "loading" : "signedOut" });
    // Supabase must finish this callback before it can answer other calls.
    if (next) setTimeout(reload);
  });
  // Other people change requests too, so look again when the tab is opened.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && accountId) void reload();
  });
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

const loading: Remote = { status: "loading" };
export const useRemote = () => useSyncExternalStore(subscribe, () => remote, () => loading);
