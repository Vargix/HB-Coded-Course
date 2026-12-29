"use client";

import type { MessageKey } from "./messages/en";
import { call } from "./remote";
import { fromInput, type RequestInput } from "./request-input";
import type { FoRequest, User } from "./types";
import type { Action } from "./workflow";

// The database decides whether a step is allowed. See supabase/migrations.

/** Runs one workflow step. Returns the problem, or undefined when it worked. */
export async function runAction(id: string, action: Exclude<Action, { type: "submit" }>): Promise<MessageKey | undefined> {
  const { problem } =
    action.type === "assign"
      ? await call("assign_request", { p_id: id, p_engineer: action.engineerId })
      : action.type === "close"
        ? await call("close_request", { p_id: id })
        : await call("decide_request", { p_id: id, p_approve: action.type === "approve", p_comment: action.comment ?? null });
  return problem;
}

/** Saves the requester's form, and submits it when asked. Gives back the serial number. */
export async function saveRequest(input: RequestInput, me: User, original: FoRequest | undefined, submit: boolean) {
  const body = fromInput(input, original ?? { requesterName: me.name });
  const { data: id, problem } = await call<string>("save_request", { p_id: original?.id ?? null, p_body: body, p_submit: submit });
  return { id, problem };
}

/** The supervisor's changes are saved together with the decision. */
export async function reviewRequest(original: FoRequest, input: RequestInput, approve: boolean, comment: string): Promise<MessageKey | undefined> {
  return (await call("review_request", { p_id: original.id, p_body: fromInput(input, original), p_approve: approve, p_comment: comment || null })).problem;
}

export type UserErrors = Partial<Record<"name" | "email" | "type" | "supervisorId" | "active", MessageKey>>;

/** Checks and saves a user. Gives back the problems found by field, if any. */
export async function saveUser(user: Omit<User, "id"> & { id?: string }): Promise<{ errors: UserErrors; problem?: MessageKey }> {
  const { data, problem } = await call<UserErrors>("save_user", { p_user: user });
  if (problem === "notAllowedNow") return { errors: { type: "errNotAllowed" } };
  return { errors: data ?? {}, problem };
}

/** For testers: act as a made-up person, or as yourself again. */
export const actAs = async (userId: string | null) => (await call("act_as", { p_user: userId })).problem;
