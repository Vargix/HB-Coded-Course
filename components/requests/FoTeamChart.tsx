"use client";

import { Panel } from "@/components/ui/Panel";
import { useI18n } from "@/lib/i18n";
import type { FoRequest } from "@/lib/types";
import { foStages, type FoStage } from "@/lib/workflow";

type Props = {
  /** Only the requests this person may see. */
  requests: FoRequest[];
  selected: string | null;
  onSelect: (stage: FoStage | null) => void;
};

/** Requests the FO Team is working on, one bar for each stage. A bar also filters the list below it. */
export function FoTeamChart({ requests, selected, onSelect }: Props) {
  const { t } = useI18n();
  const bars = foStages.map((stage) => ({ stage, count: requests.filter((r) => r.status === stage).length }));
  const total = bars.reduce((sum, b) => sum + b.count, 0);
  const longest = Math.max(...bars.map((b) => b.count));

  return (
    <Panel title={t("foTeamTitle")}>
      {total ? (
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:gap-8">
          <p className="flex items-baseline gap-3 md:w-40 md:shrink-0 md:flex-col md:gap-1">
            <span className="text-4xl leading-none font-semibold">{total}</span>
            <span className="text-sm text-muted">{t("foTeamHelp")}</span>
          </p>
          <ul className="min-w-0 grow">
            {bars.map(({ stage, count }) => (
              <li key={stage}>
                <button
                  type="button"
                  disabled={!count}
                  aria-pressed={selected === stage}
                  title={t("foTeamShare", { n: count, total })}
                  onClick={() => onSelect(selected === stage ? null : stage)}
                  className="group grid min-h-11 w-full items-center gap-x-4 rounded-md px-2 py-1 text-start enabled:hover:bg-sunken aria-pressed:bg-info-soft sm:grid-cols-[13rem_minmax(0,1fr)]"
                >
                  <span className={`text-sm ${count ? "" : "text-muted"}`}>{t(`status_${stage}`)}</span>
                  <span className="flex items-center gap-2 border-s border-field">
                    {count > 0 && <span aria-hidden="true" className="h-4 rounded-e bg-accent group-hover:bg-accent-hover" style={{ width: `calc((100% - 2.5rem) * ${count / longest})` }} />}
                    <span className={`text-sm tabular-nums ${count ? "font-semibold" : "ps-2 text-muted"}`}>{count}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-muted">{t("foTeamNone")}</p>
      )}
    </Panel>
  );
}
