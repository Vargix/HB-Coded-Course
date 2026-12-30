"use client";

import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Empty, Panel } from "@/components/ui/Panel";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/session";
import type { FoRequest } from "@/lib/types";
import { awaitsAction, canView } from "@/lib/workflow";
import { RequestTable } from "./RequestTable";
import { StatTiles, type TileKey } from "./StatTiles";

export function Dashboard() {
  const { t } = useI18n();
  const { me, db } = useApp();
  const [tile, setTile] = useState<TileKey | null>(null);

  const visible = db.requests.filter((r) => canView(r, me)).sort((a, b) => b.id.localeCompare(a.id));
  const groups: Record<TileKey, (r: FoRequest) => boolean> = {
    awaiting: (r) => awaitsAction(r, me),
    progress: (r) => !["draft", "returned", "closed", "rejected"].includes(r.status),
    returned: (r) => r.status === "returned",
    closed: (r) => r.status === "closed" || r.status === "rejected",
  };
  const count = (key: TileKey) => visible.filter(groups[key]).length;
  const rows = tile ? visible.filter(groups[tile]) : visible;

  return (
    <>
      <PageHeader title={t("dashboard")}>
        {me.type === "requester" && (
          <ButtonLink href="/requests/new" variant="primary">
            {t("newRequest")}
          </ButtonLink>
        )}
      </PageHeader>
      <StatTiles counts={{ awaiting: count("awaiting"), progress: count("progress"), returned: count("returned"), closed: count("closed") }} selected={tile} onSelect={setTile} />
      <Panel
        title={t("requests")}
        flush
        action={
          tile && (
            <Button small onClick={() => setTile(null)}>
              {t("showAll")}
            </Button>
          )
        }
      >
        {rows.length ? <RequestTable caption={t("requests")} rows={rows} /> : <Empty>{t(tile ? "noRequests" : "noRequestsYet")}</Empty>}
      </Panel>
    </>
  );
}
