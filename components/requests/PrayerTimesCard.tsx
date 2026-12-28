"use client";

import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n";
import { isUsableDate, prayerNames, usePrayerDay } from "@/lib/prayer-times";

function PrayerDaySection({ label, date }: { label: string; date: string }) {
  const { t, tx, formatDate, formatClock } = useI18n();
  const { state, retry } = usePrayerDay(date);
  return (
    <section className="flex flex-col gap-2 border-t border-line pt-3" aria-busy={state.status === "loading"}>
      <div>
        <h4 className="text-sm text-muted">{label}</h4>
        <p className="font-medium">{formatDate(date)}</p>
        {state.status === "ready" && (
          <p className="text-info">{t("hijriDate", { day: state.day.hijri.day, month: tx(state.day.hijri.month), year: state.day.hijri.year })}</p>
        )}
      </div>
      {state.status === "loading" && <p className="text-sm text-muted">{t("loading")}</p>}
      {state.status === "error" && (
        <div role="status" className="flex flex-col items-start gap-2 text-sm">
          <p>{t("prayerError")}</p>
          <Button small onClick={retry}>
            {t("tryAgain")}
          </Button>
        </div>
      )}
      {state.status === "ready" && (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-3 lg:grid-cols-1">
          {prayerNames.map((name) => (
            <div key={name} className="flex justify-between gap-2">
              <dt className="text-muted">{t(`prayer_${name}`)}</dt>
              <dd className="font-medium whitespace-nowrap tabular-nums">{formatClock(state.day.times[name])}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

/** For information only: it never blocks or changes the request. */
export function PrayerTimesCard({ startDate, endDate, className = "" }: { startDate: string; endDate: string; className?: string }) {
  const { t } = useI18n();
  const hasStart = isUsableDate(startDate);
  const hasEnd = isUsableDate(endDate);
  return (
    <aside aria-label={t("prayerTitle")} className={`flex flex-col gap-3 rounded-md border border-line bg-bg p-4 ${className}`}>
      <div>
        <h3 className="font-semibold">{t("prayerTitle")}</h3>
        <p className="text-sm text-muted">{t("prayerNote")}</p>
      </div>
      {hasStart && <PrayerDaySection label={t("startDate")} date={startDate} />}
      {hasEnd && <PrayerDaySection label={t("endDate")} date={endDate} />}
      {!hasStart && !hasEnd && <p className="text-sm">{t("prayerEmpty")}</p>}
    </aside>
  );
}
