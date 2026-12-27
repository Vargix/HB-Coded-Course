"use client";

import { applyAction, awaitsAction, type Action } from "./workflow.ts";
import { fromInput, type RequestInput } from "./request-input";
import { getDb, setDb } from "./store";
import { sameText } from "./text";
import type { Db, FoRequest, User } from "./types";
import type { MessageKey } from "./messages/en";

export function nextSerial(db: Db): string {
  const last = Math.max(0, ...db.requests.map((r) => Number(r.id.slice(3))));
  return `FO-${String(last + 1).padStart(5, "0")}`;
}

const putRequest = (db: Db, r: FoRequest): Db => ({
  ...db,
  requests: db.requests.some((x) => x.id === r.id) ? db.requests.map((x) => (x.id === r.id ? r : x)) : [...db.requests, r],
});

/** Runs one workflow step. Returns false when it is no longer allowed. */
export function runAction(id: string, action: Action, me: User): boolean {
  const db = getDb();
  const current = db.requests.find((r) => r.id === id);
  const next = current && applyAction(current, action, me, db.users, new Date().toISOString());
  if (!next) return false;
  setDb(putRequest(db, next));
  return true;
}

/** Saves the requester's form, and submits it when asked. Returns the serial number, or null if not allowed. */
export function saveRequest(input: RequestInput, me: User, options: { id?: string; date: string; submit: boolean }): string | null {
  const db = getDb();
  const original = options.id ? db.requests.find((r) => r.id === options.id) : undefined;
  if (me.type !== "requester" || !me.active) return null;
  if (options.id && (!original || !awaitsAction(original, me, db.users))) return null;

  let next: FoRequest = {
    ...(original ?? {
      id: nextSerial(db),
      requesterId: me.id,
      requesterEmail: me.email,
      date: options.date,
      status: "draft" as const,
      activity: [],
    }),
    ...fromInput(input, original ?? { requesterName: me.name }),
  };
  if (options.submit) {
    const submitted = applyAction(next, { type: "submit" }, me, db.users, new Date().toISOString());
    if (!submitted) return null;
    next = submitted;
  }
  setDb(putRequest(db, next));
  return next.id;
}

/** The supervisor's changes are saved together with the decision. */
export function reviewRequest(id: string, input: RequestInput, decision: "approve" | "reject", comment: string, me: User): boolean {
  const db = getDb();
  const original = db.requests.find((r) => r.id === id);
  if (!original || original.status !== "supervisor_review" || !awaitsAction(original, me, db.users)) return false;

  const now = new Date().toISOString();
  const edited: FoRequest = {
    ...original,
    ...fromInput(input, original),
    requesterName: original.requesterName,
    department: original.department,
  };
  if (JSON.stringify(edited) !== JSON.stringify(original)) {
    edited.activity = [...original.activity, { at: now, userId: me.id, action: "amended" }];
  }
  const next = applyAction(edited, { type: decision, comment }, me, db.users, now);
  if (!next) return false;
  setDb(putRequest(db, next));
  return true;
}

export type UserErrors = Partial<Record<"name" | "email" | "type" | "supervisorId" | "active", MessageKey>>;

/** Checks and saves a user. Returns the problems found, or an empty object when saved. */
export function saveUser(user: User, me: User): UserErrors {
  const db = getDb();
  const errors: UserErrors = {};
  const before = db.users.find((u) => u.id === user.id);
  if (me.type !== "fo_supervisor") return { type: "errNotAllowed" };

  if (sameText(user.name, "")) errors.name = "errRequired";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email)) errors.email = "errEmail";
  else if (db.users.some((u) => u.id !== user.id && u.email === user.email)) errors.email = "errEmailUsed";
  if (user.type === "requester" && !db.users.some((u) => u.id === user.supervisorId && u.type === "supervisor" && u.active))
    errors.supervisorId = "errSupervisor";

  // Stop changes that would leave requests with nobody to act on them.
  if (before) {
    const typeChanged = before.type !== user.type;
    const leaving = typeChanged || (before.active && !user.active);
    const field = typeChanged ? "type" : "active";
    if (leaving && user.id === me.id) errors[field] = "errOwnAccount";
    else if (leaving && before.type === "supervisor" && db.users.some((u) => u.supervisorId === user.id && u.active && u.type === "requester"))
      errors[field] = "errHasRequesters";
    else if (leaving && db.requests.some((r) => r.status !== "closed" && awaitingOn(r, before))) errors[field] = "errHasRequests";
  }
  if (Object.keys(errors).length) return errors;

  setDb({ ...db, users: before ? db.users.map((u) => (u.id === user.id ? user : u)) : [...db.users, user] });
  return {};
}

const awaitingOn = (r: FoRequest, u: User): boolean =>
  (u.type === "requester" && r.requesterId === u.id) ||
  (u.type === "fo_engineer" && r.engineerId === u.id && ["under_assessment", "reassessment", "fo_approval", "execution"].includes(r.status));
