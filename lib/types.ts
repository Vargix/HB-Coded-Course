export type Lang = "en" | "ar";

/** Sample data is bilingual. Text typed by a user is kept as typed. */
export type LText = string | { en: string; ar: string };

export type UserType = "requester" | "supervisor" | "fo_supervisor" | "fo_engineer";

export type User = {
  id: string;
  name: LText;
  email: string;
  type: UserType;
  department: string;
  /** The supervisor this person chose last. */
  supervisorId?: string;
  active: boolean;
  joinedAt: string;
  /** Where the profile picture is kept in storage. */
  avatar?: string;
};

export type Status =
  | "draft"
  | "supervisor_review"
  | "awaiting_assignment"
  | "under_assessment"
  | "fo_approval"
  | "reassessment"
  | "execution"
  | "closed"
  | "returned"
  | "rejected";

export type LinkRow = { source: LText; destination: LText; bandwidth: string };
export type Attachment = {
  id: string;
  name: string;
  size: number;
  /** Where the file is kept in storage. */
  path: string;
};

export type ActivityAction =
  | "submitted"
  | "resubmitted"
  | "amended"
  | "approved"
  | "rejected"
  | "assigned"
  | "closed"
  | "handed_back";

export type Activity = {
  at: string;
  userId: string;
  action: ActivityAction;
  comment?: LText;
  /** The engineer, when the action is "assigned". */
  targetId?: string;
};

export type FoRequest = {
  id: string;
  requesterId: string;
  requesterName: LText;
  requesterEmail: string;
  department: LText;
  date: string;
  links: LinkRow[];
  linkType: "permanent" | "temporary";
  startDate: string;
  endDate: string;
  justification: LText;
  attachments: Attachment[];
  status: Status;
  /** The requester's supervisor who reviews it. */
  supervisorId?: string;
  engineerId?: string;
  assessment?: LText;
  activity: Activity[];
};

export type RoleRequest = {
  id: string;
  userId: string;
  fromType: UserType;
  type: UserType;
  reason: string;
  status: "pending" | "accepted" | "rejected";
  at: string;
  decidedAt?: string;
};

export type Db = { users: User[]; requests: FoRequest[] };

/** What the database sends to the signed-in person. */
export type AppData = Db & {
  meId: string;
  nextSerial: string;
  /** The active supervisors a requester can choose from. */
  supervisors: Pick<User, "id" | "name">[];
  roleRequests: RoleRequest[];
};
