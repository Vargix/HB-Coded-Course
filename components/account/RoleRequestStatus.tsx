"use client";

import { useI18n } from "@/lib/i18n";
import type { RoleRequest } from "@/lib/types";

const tones: Record<RoleRequest["status"], string> = {
  pending: "bg-info-soft text-info",
  accepted: "bg-ok-soft text-ok",
  rejected: "bg-bad-soft text-bad",
};

export function RoleRequestStatus({ request: r }: { request: RoleRequest }) {
  const { t, formatDate } = useI18n();
  return (
    <div className={`rounded-md px-4 py-3 ${tones[r.status]}`}>
      <p className="font-semibold">{t(`role_${r.status}`, { role: t(`type_${r.type}`) })}</p>
      <p className="text-sm">{formatDate(r.decidedAt ?? r.at)}</p>
    </div>
  );
}
