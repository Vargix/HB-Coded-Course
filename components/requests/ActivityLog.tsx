"use client";

import { DataTable } from "@/components/ui/DataTable";
import { Empty } from "@/components/ui/Panel";
import { Person } from "@/components/users/Person";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/session";
import type { FoRequest } from "@/lib/types";

export function ActivityLog({ request }: { request: FoRequest }) {
  const { t, tx, formatDateTime } = useI18n();
  const { db } = useApp();
  const nameOf = (id?: string) => tx(db.users.find((u) => u.id === id)?.name);
  if (!request.activity.length) return <Empty>{t("noActivity")}</Empty>;
  return (
    <DataTable
      caption={t("activity")}
      rows={request.activity.map((a, i) => ({ ...a, key: String(i) }))}
      rowKey={(a) => a.key}
      columns={[
        { key: "at", label: t("dateTime"), cell: (a) => formatDateTime(a.at) },
        { key: "user", label: t("user"), cell: (a) => <Person id={a.userId} /> },
        { key: "action", label: t("action"), cell: (a) => t(`act_${a.action}`) },
        {
          key: "comment",
          label: t("comments"),
          cell: (a) => (a.targetId ? t("assignedTo", { name: nameOf(a.targetId) }) : a.comment ? <span className="whitespace-pre-line">{tx(a.comment)}</span> : null),
        },
      ]}
    />
  );
}
