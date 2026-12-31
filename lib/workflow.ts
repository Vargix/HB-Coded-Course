import type { Activity, FoRequest, LText, Status, User, UserType } from "./types";

export type Action =
  | { type: "submit" }
  | { type: "approve"; comment?: LText }
  | { type: "reject"; comment: LText }
  | { type: "assign"; engineerId: string }
  | { type: "close" };

/** Who a request is waiting for, by status. */
export const currentlyWith: Record<Status, UserType | null> = {
  draft: "requester",
  returned: "requester",
  supervisor_review: "supervisor",
  awaiting_assignment: "fo_supervisor",
  under_assessment: "fo_engineer",
  reassessment: "fo_engineer",
  fo_approval: "fo_supervisor",
  execution: "fo_engineer",
  closed: null,
  rejected: null,
};

/** The stages the FO Team works on, in order: after the supervisor approves and before closing. */
export const foStages = ["awaiting_assignment", "under_assessment", "reassessment", "fo_approval", "execution"] as const satisfies Status[];
export type FoStage = (typeof foStages)[number];

/** Position on the seven-step tracker. */
export const stepIndex: Record<Status, number> = {
  draft: 0,
  returned: 0,
  supervisor_review: 1,
  awaiting_assignment: 2,
  under_assessment: 3,
  reassessment: 3,
  fo_approval: 4,
  execution: 5,
  closed: 6,
  rejected: 0,
};

export function canView(r: FoRequest, me: User): boolean {
  if (r.requesterId === me.id) return true;
  if (r.status === "draft") return false;
  switch (me.type) {
    case "fo_supervisor":
      return true;
    case "supervisor":
      return r.supervisorId === me.id;
    case "fo_engineer":
      return r.engineerId === me.id;
    default:
      return false;
  }
}

/** True when the next step belongs to this user. */
export function awaitsAction(r: FoRequest, me: User): boolean {
  return currentlyWith[r.status] === me.type && canView(r, me);
}

const approveTo: Partial<Record<Status, Status>> = {
  supervisor_review: "awaiting_assignment",
  under_assessment: "fo_approval",
  reassessment: "fo_approval",
  fo_approval: "execution",
};

const rejectTo: Partial<Record<Status, Status>> = {
  supervisor_review: "returned",
  under_assessment: "returned",
  reassessment: "returned",
  fo_approval: "reassessment",
};

/** Applies one workflow step. Returns null when the step is not allowed. */
export function applyAction(
  r: FoRequest,
  action: Action,
  me: User,
  users: User[],
  now: string,
): FoRequest | null {
  if (!me.active || !awaitsAction(r, me)) return null;

  const move = (status: Status, entry: Omit<Activity, "at" | "userId">, extra: Partial<FoRequest> = {}) => ({
    ...r,
    ...extra,
    status,
    activity: [...r.activity, { at: now, userId: me.id, ...entry }],
  });

  switch (action.type) {
    case "submit":
      if (r.status === "draft") return move("supervisor_review", { action: "submitted" });
      if (r.status === "returned") return move("supervisor_review", { action: "resubmitted" });
      return null;
    case "approve":
    case "reject": {
      const next = (action.type === "approve" ? approveTo : rejectTo)[r.status];
      if (!next) return null;
      const isAssessment = me.type === "fo_engineer";
      if ((action.type === "reject" || isAssessment) && !action.comment) return null;
      return move(
        next,
        { action: action.type === "approve" ? "approved" : "rejected", comment: action.comment || undefined },
        isAssessment ? { assessment: action.comment } : {},
      );
    }
    case "assign": {
      const engineer = users.find((u) => u.id === action.engineerId);
      if (r.status !== "awaiting_assignment" || engineer?.type !== "fo_engineer" || !engineer.active) return null;
      return move("under_assessment", { action: "assigned", targetId: engineer.id }, { engineerId: engineer.id });
    }
    case "close":
      return r.status === "execution" ? move("closed", { action: "closed" }) : null;
  }
}
