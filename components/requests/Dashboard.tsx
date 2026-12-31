"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Empty, Panel } from "@/components/ui/Panel";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/session";
import type { FoRequest } from "@/lib/types";
import { awaitsAction, canView, type FoStage } from "@/lib/workflow";
import { FoTeamChart } from "./FoTeamChart";
import { RequestTable } from "./RequestTable";
import { StatTiles, type TileKey } from "./StatTiles";

export function Dashboard() {
  const { t } = useI18n();
  const { me, db } = useApp();
  // A tile, or a stage in the chart.
  const [filter, setFilter] = useState<TileKey | FoStage | null>(null);

  const visible = db.requests.filter((r) => canView(r, me)).sort((a, b) => b.id.localeCompare(a.id));
  const groups: Record<TileKey, (r: FoRequest) => boolean> = {
    awaiting: (r) => awaitsAction(r, me),
    progress: (r) => !["draft", "returned", "closed", "rejected"].includes(r.status),
    returned: (r) => r.status === "returned",
    closed: (r) => r.status === "closed" || r.status === "rejected",
  };
  const count = (key: TileKey) => visible.filter(groups[key]).length;
  const inFilter = (r: FoRequest) => !filter || (filter in groups ? groups[filter as TileKey](r) : r.status === filter);
  const rows = visible.filter(inFilter);

  return (
    <>
      <PageHeader title={t("dashboard")}>
        {me.type === "requester" && (
          <ButtonLink href="/requests/new" variant="primary">
            {t("newRequest")}
          </ButtonLink>
        )}
      </PageHeader>
      <StatTiles counts={{ awaiting: count("awaiting"), progress: count("progress"), returned: count("returned"), closed: count("closed") }} selected={filter} onSelect={setFilter} />
      <FoTeamChart requests={visible} selected={filter} onSelect={setFilter} />
      <Panel
        title={t("requests")}
        flush
        action={
          filter && (
            <Button small onClick={() => setFilter(null)}>
              {t("showAll")}
            </Button>
          )
        }
      >
        {rows.length ? <RequestTable caption={t("requests")} rows={rows} /> : <Empty>{t(filter ? "noRequests" : "noRequestsYet")}</Empty>}
      </Panel>
    </>
  );
}
