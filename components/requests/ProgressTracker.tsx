"use client";

import { Icon } from "@/components/ui/Icon";
import { useI18n } from "@/lib/i18n";
import type { MessageKey } from "@/lib/messages/en";
import type { Status } from "@/lib/types";
import { stepIndex } from "@/lib/workflow";

/** The seven steps, joined like one fiber strand. Vertical on phones, horizontal on wider screens. */
export function ProgressTracker({ status }: { status: Status }) {
  const { t } = useI18n();
  const current = stepIndex[status];
  const sentBack = status === "returned" || status === "reassessment" || status === "rejected";
  return (
    <ol className="flex flex-col md:flex-row">
      {Array.from({ length: 7 }, (_, i) => {
        const done = i < current || status === "closed";
        const active = i === current && !done;
        const dot = done
          ? "border-ok bg-ok text-surface"
          : active
            ? sentBack
              ? "border-bad bg-bad-soft"
              : "border-warn bg-warn-soft"
            : "border-field bg-surface";
        return (
          <li key={i} aria-current={active ? "step" : undefined} className="relative flex gap-3 pb-5 last:pb-0 md:flex-1 md:flex-col md:items-center md:gap-2 md:pb-0 md:text-center">
            {i < 6 && (
              <span
                aria-hidden="true"
                className={`absolute start-[0.8125rem] top-7 bottom-0 w-0.5 md:start-[calc(50%+0.875rem)] md:end-[calc(-50%+0.875rem)] md:top-[0.8125rem] md:bottom-auto md:h-0.5 md:w-auto ${i < current ? "bg-ok" : "bg-line"}`}
              />
            )}
            <span className={`flex size-7 shrink-0 items-center justify-center rounded-full border-2 ${dot}`}>{done && <Icon name="check" className="size-4" />}</span>
            <span className={`pt-0.5 text-sm md:px-1 md:pt-0 ${active ? "font-semibold" : done ? "" : "text-muted"}`}>
              {t(`step_${i}` as MessageKey)}
              <span className="sr-only">: {t(done ? "stepDone" : active ? "stepCurrent" : "stepNext")}</span>
              {active && sentBack && <span className="block font-normal text-bad">{t(`status_${status}`)}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
