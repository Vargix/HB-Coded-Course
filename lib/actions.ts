"use client";

import type { MessageKey } from "./messages/en";
import { call } from "./remote";
import { fromInput, type RequestInput } from "./request-input";
import type { FoRequest, LText, User, UserType } from "./types";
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

export type UserErrors = Partial<Record<"name" | "department" | "type" | "active", MessageKey>>;

/** Saves the signed-in person's own name and department. */
export async function saveProfile(name: LText, department: string): Promise<{ errors: UserErrors; problem?: MessageKey }> {
  const { data, problem } = await call<UserErrors>("save_profile", { p_name: name, p_department: department });
  return { errors: data ?? {}, problem };
}

/** Closes the signed-in person's account. Their records stay. */
export async function disableMyAccount(): Promise<MessageKey | undefined> {
  const { data, problem } = await call<UserErrors>("disable_my_account", {});
  return problem ?? data?.active;
}

/** Asks the FO Supervisor for a different role. */
export const requestRole = async (type: UserType, reason: string) => (await call("request_role", { p_type: type, p_reason: reason })).problem;

export async function decideRoleRequest(id: string, accept: boolean): Promise<MessageKey | undefined> {
  const { data, problem } = await call<UserErrors>("decide_role_request", { p_id: id, p_accept: accept });
  return problem ?? data?.type;
}

/** Checks and saves a user. Gives back the problems found by field, if any. */
export async function saveUser(user: Pick<User, "id" | "name" | "department" | "type" | "active">): Promise<{ errors: UserErrors; problem?: MessageKey }> {
  const { data, problem } = await call<UserErrors>("save_user", { p_user: user });
  if (problem === "notAllowedNow") return { errors: { type: "errNotAllowed" } };
  return { errors: data ?? {}, problem };
}
