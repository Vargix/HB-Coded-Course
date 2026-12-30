"use client";

import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { Empty, Panel } from "@/components/ui/Panel";
import { decideRoleRequest } from "@/lib/actions";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/session";
import { notify } from "@/lib/store";
import type { RoleRequest } from "@/lib/types";
import { useBusy } from "@/lib/useBusy";
import { Person } from "./Person";

/** People asking for a different role. The FO Supervisor accepts or rejects. */
export function RoleRequests() {
  const { t, tx, formatDateTime } = useI18n();
  const { db } = useApp();
  const { busy, run } = useBusy();
  const rows = db.roleRequests.filter((r) => r.status === "pending");
  const nameOf = (r: RoleRequest) => tx(db.users.find((u) => u.id === r.userId)?.name);

  const decide = (r: RoleRequest, accept: boolean) =>
    run(async () => {
      const problem = await decideRoleRequest(r.id, accept);
      notify(t(problem ?? (accept ? "roleAcceptedDone" : "roleRejectedDone"), { name: nameOf(r) }));
    });

  return (
    <Panel title={t("roleRequests")} flush>
      {rows.length ? (
        <DataTable
          caption={t("roleRequests")}
          rows={rows}
          rowKey={(r) => r.id}
          columns={[
            { key: "name", label: t("name"), cell: (r) => <Person id={r.userId} strong /> },
            { key: "from", label: t("currentRole"), cell: (r) => t(`type_${r.fromType}`) },
            { key: "to", label: t("newRole"), cell: (r) => t(`type_${r.type}`) },
            { key: "reason", label: t("reason"), cell: (r) => <span className="break-words whitespace-pre-line">{r.reason}</span> },
            { key: "at", label: t("dateTime"), cell: (r) => formatDateTime(r.at) },
            {
              key: "actions",
              label: t("actions"),
              cell: (r) => (
                <div className="flex flex-wrap gap-2">
                  <Button small variant="ok" disabled={busy} aria-label={t("acceptFor", { name: nameOf(r) })} onClick={() => void decide(r, true)}>
                    {t("accept")}
                  </Button>
                  <Button small variant="bad" disabled={busy} aria-label={t("rejectFor", { name: nameOf(r) })} onClick={() => void decide(r, false)}>
                    {t("reject")}
                  </Button>
                </div>
              ),
            },
          ]}
        />
      ) : (
        <Empty>{t("noRoleRequests")}</Empty>
      )}
    </Panel>
  );
}
