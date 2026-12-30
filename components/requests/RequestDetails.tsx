"use client";

import type { ReactNode } from "react";
import { DataTable } from "@/components/ui/DataTable";
import { Person } from "@/components/users/Person";
import { useI18n } from "@/lib/i18n";
import type { FoRequest } from "@/lib/types";
import { AttachmentList } from "./Attachments";

function Item({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`min-w-0 ${wide ? "sm:col-span-2 lg:col-span-3" : ""}`}>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="break-words whitespace-pre-line">{children || "–"}</dd>
    </div>
  );
}

/** The request, read only. */
export function RequestDetails({ request: r }: { request: FoRequest }) {
  const { t, tx, formatDate } = useI18n();
  return (
    <div className="flex flex-col gap-5">
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Item label={t("requesterName")}>
          <Person id={r.requesterId} name={r.requesterName} />
        </Item>
        <Item label={t("requesterEmail")}>
          <bdi>{r.requesterEmail}</bdi>
        </Item>
        <Item label={t("requesterDepartment")}>{tx(r.department)}</Item>
        <Item label={t("type_supervisor")}>{r.supervisorId && <Person id={r.supervisorId} />}</Item>
        <Item label={t("requestDate")}>{formatDate(r.date)}</Item>
        <Item label={t("linkType")}>{t(r.linkType)}</Item>
        {r.linkType === "temporary" && (
          <>
            <Item label={t("startDate")}>{formatDate(r.startDate)}</Item>
            <Item label={t("endDate")}>{formatDate(r.endDate)}</Item>
          </>
        )}
        <Item label={t("justification")} wide>
          {tx(r.justification)}
        </Item>
        {r.assessment && (
          <Item label={t("assessment")} wide>
            {tx(r.assessment)}
          </Item>
        )}
      </dl>
      <div className="overflow-hidden rounded-md border border-line">
        <DataTable
          caption={t("linkDetails")}
          rows={r.links.map((l, i) => ({ ...l, n: i + 1 }))}
          rowKey={(l) => String(l.n)}
          columns={[
            { key: "n", label: t("links"), cell: (l) => l.n },
            { key: "source", label: t("source"), cell: (l) => tx(l.source) },
            { key: "destination", label: t("destination"), cell: (l) => tx(l.destination) },
            { key: "bandwidth", label: t("bandwidth"), cell: (l) => <bdi>{l.bandwidth}</bdi> },
          ]}
        />
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="text-sm text-muted">{t("attachments")}</h3>
        <AttachmentList files={r.attachments} />
      </div>
    </div>
  );
}
