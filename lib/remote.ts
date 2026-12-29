"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import type { MessageKey } from "./messages/en";
import type { AppData, Person } from "./types";

// Requests and users live in Supabase. This file keeps a copy of what the
// chosen person may see, and loads it again after every change.
// There is no login for now: see supabase/migrations/20261229094253_open_demo.sql.

type Remote =
  | { status: "loading" | "failed"; data?: undefined; people?: undefined }
  | { status: "choosing"; data?: undefined; people: Person[] }
  | { status: "ready"; data: AppData; people?: undefined };

// Kept for this tab only, so two tabs can be two different people.
const USER_KEY = "fo-provisioning-user";

let remote: Remote = { status: "loading" };
let latestLoad = 0;
const listeners = new Set<() => void>();

function set(next: Remote) {
  remote = next;
  listeners.forEach((l) => l());
}

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "", {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (url, init) => {
        const headers = new Headers(init?.headers);
        const userId = sessionStorage.getItem(USER_KEY);
        if (userId) headers.set("x-acting-as", userId);
        return fetch(url, { ...init, headers });
      },
    },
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
  if (mine !== latestLoad) return;
  if (error || !data) {
    if (remote.status !== "ready") set({ status: "failed" });
    return;
  }
  // No one is chosen yet, or the chosen person was made inactive.
  set(data.meId ? { status: "ready", data: withoutNulls(data) as AppData } : { status: "choosing", people: data.testUsers ?? [] });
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

/** Uses the website as this person, or goes back to the list of people. */
export function chooseUser(id: string | null) {
  if (id) sessionStorage.setItem(USER_KEY, id);
  else sessionStorage.removeItem(USER_KEY);
  retry();
}

let started = false;
function start() {
  if (started) return;
  started = true;
  void reload();
  // Other people change requests too, so look again when the tab is opened.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") void reload();
  });
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

const loading: Remote = { status: "loading" };
export const useRemote = () => useSyncExternalStore(subscribe, () => remote, () => loading);
