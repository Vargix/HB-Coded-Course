"use client";

import { Alert } from "@/components/ui/Alert";
import { useI18n } from "@/lib/i18n";
import type { FoRequest } from "@/lib/types";

/** Why the request was last rejected or handed back. */
export function RejectionReason({ request }: { request: FoRequest }) {
  const { t, tx } = useI18n();
  if (!["returned", "reassessment", "rejected"].includes(request.status)) return null;
  const last = request.activity.findLast((a) => a.action === "rejected" || a.action === "handed_back");
  return (
    <Alert title={t(last?.action === "handed_back" ? "handedBackBecause" : "rejectedBecause")}>
      <p className="whitespace-pre-line">{tx(last?.comment)}</p>
    </Alert>
  );
}
