"use client";

import { Alert } from "@/components/ui/Alert";
import { useI18n } from "@/lib/i18n";
import type { FoRequest } from "@/lib/types";

/** The latest rejection comment, while the request is waiting to be corrected. */
export function RejectionReason({ request }: { request: FoRequest }) {
  const { t, tx } = useI18n();
  if (request.status !== "returned" && request.status !== "reassessment") return null;
  const last = request.activity.findLast((a) => a.action === "rejected");
  return (
    <Alert title={t("rejectedBecause")}>
      <p className="whitespace-pre-line">{tx(last?.comment)}</p>
    </Alert>
  );
}
