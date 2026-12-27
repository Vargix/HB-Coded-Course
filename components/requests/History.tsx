"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, ButtonLink } from "@/components/ui/Button";
import { SelectField, TextField } from "@/components/ui/Field";
import { Empty, Panel } from "@/components/ui/Panel";
import { useI18n } from "@/lib/i18n";
import type { MessageKey } from "@/lib/messages/en";
import { useApp } from "@/lib/session";
import { matches } from "@/lib/text";
import type { FoRequest, Status } from "@/lib/types";
import { canView, currentlyWith } from "@/lib/workflow";
import { ActivityLog } from "./ActivityLog";
import { ProgressTracker } from "./ProgressTracker";
import { RequestTable } from "./RequestTable";

const noFilters = { term: "", status: "", department: "", from: "", to: "" };
const localDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA");
const departmentKey = (r: FoRequest) => (typeof r.department === "string" ? r.department : r.department.en);

export function History() {
  const { t, tx } = useI18n();
  const { me, db } = useApp();
  const [filters, setFilters] = useState(noFilters);
  const [selectedId, setSelectedId] = useState("");
  const set = (patch: Partial<typeof noFilters>) => setFilters((prev) => ({ ...prev, ...patch }));

  const visible = db.requests.filter((r) => canView(r, me, db.users)).sort((a, b) => b.id.localeCompare(a.id));
  const departments = new Map(visible.filter(departmentKey).map((r) => [departmentKey(r), tx(r.department)]));
  const term = filters.term.trim().toLowerCase();
  const rows = visible.filter(
    (r) =>
      (!term || [r.id, r.requesterName, r.requesterEmail, ...r.links.flatMap((l) => [l.source, l.destination])].some((v) => matches(v, term))) &&
      (!filters.status || r.status === filters.status) &&
      (!filters.department || departmentKey(r) === filters.department) &&
      (!filters.from || localDay(r.date) >= filters.from) &&
      (!filters.to || localDay(r.date) <= filters.to),
  );
  const selected = rows.find((r) => r.id === selectedId) ?? rows[0];
  const filtered = Object.values(filters).some(Boolean);

  return (
    <>
      <PageHeader title={t("history")} />
      <Panel>
        <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TextField className="sm:col-span-2 lg:col-span-4" label={t("searchLabel")} type="search" placeholder={t("searchRequests")} value={filters.term} onChange={(e) => set({ term: e.target.value })} />
          <SelectField
            label={t("status")}
            value={filters.status}
            onChange={(e) => set({ status: e.target.value })}
            options={[{ value: "", label: t("allStatuses") }, ...(Object.keys(currentlyWith) as Status[]).map((s) => ({ value: s, label: t(`status_${s}` as MessageKey) }))]}
          />
          <SelectField
            label={t("department")}
            value={filters.department}
            onChange={(e) => set({ department: e.target.value })}
            options={[{ value: "", label: t("allDepartments") }, ...[...departments].map(([value, label]) => ({ value, label }))]}
          />
          <TextField label={t("fromDate")} type="date" value={filters.from} onChange={(e) => set({ from: e.target.value })} />
          <TextField label={t("toDate")} type="date" value={filters.to} onChange={(e) => set({ to: e.target.value })} />
        </div>
      </Panel>
      <Panel
        title={t("requests")}
        flush
        action={
          filtered && (
            <Button small onClick={() => setFilters(noFilters)}>
              {t("clearFilters")}
            </Button>
          )
        }
      >
        {rows.length ? (
          <>
            <p className="px-4 pb-3 text-sm text-muted md:px-5">{t("historyHelp")}</p>
            <RequestTable caption={t("requests")} rows={rows} selectedId={selected?.id} onSelect={setSelectedId} />
          </>
        ) : (
          <Empty>{t(filtered ? "noMatches" : "noRequestsYet")}</Empty>
        )}
      </Panel>
      {selected && (
        <Panel
          title={t("tracking", { id: selected.id })}
          flush
          action={
            <ButtonLink small href={`/requests/${selected.id}`}>
              {t("openRequest")}
            </ButtonLink>
          }
        >
          <div className="px-4 pt-2 pb-6 md:px-5">
            <ProgressTracker status={selected.status} />
          </div>
          <h3 className="px-4 pb-2 font-semibold md:px-5">{t("activity")}</h3>
          <ActivityLog request={selected} />
        </Panel>
      )}
    </>
  );
}
