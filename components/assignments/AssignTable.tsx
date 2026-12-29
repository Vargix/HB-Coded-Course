"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { Select } from "@/components/ui/Field";
import { Empty, Panel } from "@/components/ui/Panel";
import { runAction } from "@/lib/actions";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/session";
import { notify } from "@/lib/store";
import { useBusy } from "@/lib/useBusy";
import type { FoRequest } from "@/lib/types";

function AssignControl({ request }: { request: FoRequest }) {
  const { t, tx } = useI18n();
  const { db } = useApp();
  const { busy, run } = useBusy();
  const engineers = db.users.filter((u) => u.type === "fo_engineer" && u.active);
  // A request that comes round again suggests the engineer it had before.
  const [engineerId, setEngineerId] = useState(engineers.some((u) => u.id === request.engineerId) ? request.engineerId! : "");
  const [missing, setMissing] = useState(false);

  const assign = () => {
    const engineer = engineers.find((u) => u.id === engineerId);
    if (!engineer) return setMissing(true);
    void run(async () => {
      const problem = await runAction(request.id, { type: "assign", engineerId });
      notify(t(problem ?? "assignedDone", { id: request.id, name: tx(engineer.name) }));
    });
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2">
        <Select
          className="grow basis-32"
          aria-label={t("assignFor", { id: request.id })}
          aria-invalid={missing || undefined}
          invalid={missing}
          value={engineerId}
          onChange={(e) => {
            setEngineerId(e.target.value);
            setMissing(false);
          }}
          options={[{ value: "", label: t("selectEngineer") }, ...engineers.map((u) => ({ value: u.id, label: tx(u.name) }))]}
        />
        <Button variant="primary" disabled={busy} onClick={assign}>
          {t("assign")}
        </Button>
      </div>
      {missing && (
        <p role="alert" className="text-sm text-bad">
          {t("errPickEngineer")}
        </p>
      )}
    </div>
  );
}

export function AssignTable() {
  const { t, tx } = useI18n();
  const { db } = useApp();
  const rows = db.requests.filter((r) => r.status === "awaiting_assignment");
  return (
    <Panel title={t("waitingEngineer")} flush>
      {rows.length ? (
        <DataTable
          caption={t("waitingEngineer")}
          rows={rows}
          rowKey={(r) => r.id}
          columns={[
            {
              key: "id",
              label: t("requestNo"),
              cell: (r) => (
                <Link href={`/requests/${r.id}`} className="font-medium text-accent hover:underline">
                  <bdi>{r.id}</bdi>
                </Link>
              ),
            },
            { key: "department", label: t("department"), cell: (r) => tx(r.department) },
            { key: "links", label: t("links"), cell: (r) => r.links.length },
            { key: "assign", label: t("assignTo"), cell: (r) => <AssignControl request={r} /> },
          ]}
        />
      ) : (
        <Empty>{t("noneToAssign")}</Empty>
      )}
    </Panel>
  );
}
