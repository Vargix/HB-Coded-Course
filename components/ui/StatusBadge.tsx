"use client";

import { useI18n } from "@/lib/i18n";
import type { Status } from "@/lib/types";

const tones: Record<Status, string> = {
  draft: "bg-sunken text-muted",
  supervisor_review: "bg-info-soft text-info",
  awaiting_assignment: "bg-info-soft text-info",
  under_assessment: "bg-warn-soft text-warn",
  fo_approval: "bg-info-soft text-info",
  reassessment: "bg-bad-soft text-bad",
  execution: "bg-warn-soft text-warn",
  closed: "bg-ok-soft text-ok",
  returned: "bg-bad-soft text-bad",
  rejected: "bg-bad-soft text-bad",
};

export function StatusBadge({ status }: { status: Status }) {
  const { t } = useI18n();
  return <span className={`inline-block w-fit rounded px-2 py-0.5 text-sm font-medium ${tones[status]}`}>{t(`status_${status}`)}</span>;
}
