import type { Attachment, FoRequest, Lang, User } from "./types";
import type { MessageKey } from "./messages/en";
import { keepText, pick } from "./text";

export const MAX_LINKS = 50;

/** What the request form holds while someone types. */
export type RequestInput = {
  requesterName: string;
  department: string;
  supervisorId: string;
  linkCount: string;
  links: { source: string; destination: string; bandwidth: string }[];
  linkType: "permanent" | "temporary";
  startDate: string;
  endDate: string;
  justification: string;
  attachments: Attachment[];
};

export type InputErrors = Record<string, MessageKey>;

export const emptyLink = { source: "", destination: "", bandwidth: "" };

export function newInput(user: User, lang: Lang): RequestInput {
  return {
    requesterName: pick(user.name, lang),
    department: user.department,
    supervisorId: user.supervisorId ?? "",
    linkCount: "1",
    links: [emptyLink],
    linkType: "permanent",
    startDate: "",
    endDate: "",
    justification: "",
    attachments: [],
  };
}

export function toInput(r: FoRequest, lang: Lang): RequestInput {
  return {
    requesterName: pick(r.requesterName, lang),
    department: pick(r.department, lang),
    supervisorId: r.supervisorId ?? "",
    linkCount: String(r.links.length),
    links: r.links.map((l) => ({ source: pick(l.source, lang), destination: pick(l.destination, lang), bandwidth: l.bandwidth })),
    linkType: r.linkType,
    startDate: r.startDate,
    endDate: r.endDate,
    justification: pick(r.justification, lang),
    attachments: r.attachments,
  };
}

/** The number of rows to show. An unfinished or invalid number shows one row. */
export function rowCount(linkCount: string): number {
  const n = Number(linkCount);
  return Number.isInteger(n) && n >= 1 ? Math.min(n, MAX_LINKS) : 1;
}

export const visibleLinks = (input: RequestInput) =>
  Array.from({ length: rowCount(input.linkCount) }, (_, i) => input.links[i] ?? emptyLink);

export function fromInput(input: RequestInput, original?: Partial<FoRequest>) {
  const temporary = input.linkType === "temporary";
  return {
    requesterName: keepText(original?.requesterName, input.requesterName),
    department: keepText(original?.department, input.department),
    supervisorId: input.supervisorId,
    links: visibleLinks(input).map((l, i) => ({
      source: keepText(original?.links?.[i]?.source, l.source),
      destination: keepText(original?.links?.[i]?.destination, l.destination),
      bandwidth: l.bandwidth.trim(),
    })),
    linkType: input.linkType,
    startDate: temporary ? input.startDate : "",
    endDate: temporary ? input.endDate : "",
    justification: keepText(original?.justification, input.justification),
    attachments: input.attachments,
  };
}

export function validateRequest(input: RequestInput): InputErrors {
  const errors: InputErrors = {};
  const need = (key: string, value: string) => {
    if (!value.trim()) errors[key] = "errRequired";
  };
  need("requesterName", input.requesterName);
  need("department", input.department);
  if (!input.supervisorId) errors.supervisorId = "errSupervisor";
  const n = Number(input.linkCount);
  if (!Number.isInteger(n) || n < 1 || n > MAX_LINKS) errors.linkCount = "errLinkCount";
  visibleLinks(input).forEach((l, i) => {
    need(`links.${i}.source`, l.source);
    need(`links.${i}.destination`, l.destination);
    need(`links.${i}.bandwidth`, l.bandwidth);
  });
  if (input.linkType === "temporary") {
    need("startDate", input.startDate);
    need("endDate", input.endDate);
    if (input.startDate && input.endDate && input.endDate < input.startDate) errors.endDate = "errDateOrder";
  }
  need("justification", input.justification);
  return errors;
}
