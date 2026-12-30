"use client";

import Link from "next/link";
import { DataTable, stretched, type Column } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Person } from "@/components/users/Person";
import { useI18n } from "@/lib/i18n";
import type { FoRequest } from "@/lib/types";
import { currentlyWith } from "@/lib/workflow";

type Props = {
  caption: string;
  rows: FoRequest[];
  /** With onSelect, a row is selected in place. Without it, a row opens the request. */
  onSelect?: (id: string) => void;
  selectedId?: string;
  showLinks?: boolean;
};

export function RequestTable({ caption, rows, onSelect, selectedId, showLinks }: Props) {
  const { t, tx } = useI18n();
  const columns: Column<FoRequest>[] = [
    {
      key: "id",
      label: t("requestNo"),
      cell: (r) =>
        onSelect ? (
          <button type="button" className={stretched} aria-pressed={r.id === selectedId} onClick={() => onSelect(r.id)}>
            <bdi>{r.id}</bdi>
          </button>
        ) : (
          <Link href={`/requests/${r.id}`} className={stretched}>
            <bdi>{r.id}</bdi>
          </Link>
        ),
    },
    { key: "requester", label: t("type_requester"), cell: (r) => <Person id={r.requesterId} name={r.requesterName} /> },
    { key: "department", label: t("department"), cell: (r) => tx(r.department) },
    ...(showLinks ? [{ key: "links", label: t("links"), cell: (r: FoRequest) => r.links.length }] : []),
    { key: "status", label: t("status"), cell: (r) => <StatusBadge status={r.status} /> },
    ...(showLinks
      ? []
      : [
          {
            key: "with",
            label: t("currentlyWith"),
            cell: (r: FoRequest) => {
              const type = currentlyWith[r.status];
              return type ? t(`type_${type}`) : t("nobody");
            },
          },
        ]),
  ];
  return <DataTable caption={caption} columns={columns} rows={rows} rowKey={(r) => r.id} interactive selectedKey={selectedId} />;
}
