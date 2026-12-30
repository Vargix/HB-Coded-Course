"use client";

import type { Dispatch, SetStateAction } from "react";
import { SelectField, TextArea, TextField } from "@/components/ui/Field";
import { useI18n } from "@/lib/i18n";
import { emptyLink, MAX_LINKS, visibleLinks, type InputErrors, type RequestInput } from "@/lib/request-input";
import { AttachmentsField } from "./Attachments";
import { PrayerTimesCard } from "./PrayerTimesCard";
import { SupervisorField } from "./SupervisorField";

type Props = {
  input: RequestInput;
  setInput: Dispatch<SetStateAction<RequestInput>>;
  errors: InputErrors;
  serial: string;
  date: string;
  email: string;
  /** The supervisor may change the request, but not who sent it. */
  reviewing?: boolean;
};

export function RequestFields({ input, setInput, errors, serial, date, email, reviewing }: Props) {
  const { t, formatDateTime } = useI18n();
  const set = (patch: Partial<RequestInput>) => setInput((prev) => ({ ...prev, ...patch }));
  const setLink = (index: number, patch: Partial<typeof emptyLink>) =>
    setInput((prev) => {
      const links = Array.from({ length: Math.max(prev.links.length, index + 1) }, (_, i) => prev.links[i] ?? emptyLink);
      links[index] = { ...links[index], ...patch };
      return { ...prev, links };
    });

  const temporary = input.linkType === "temporary";

  return (
    <div className="flex flex-col gap-6">
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <TextField label={t("serial")} value={serial} readOnly dir="ltr" className="rtl:[&_input]:text-right" hint={reviewing ? undefined : t("serialHint")} />
        <TextField label={t("requestDate")} value={formatDateTime(date)} readOnly />
        <TextField label={t("requesterName")} value={input.requesterName} readOnly={reviewing} error={errors.requesterName} onChange={(e) => set({ requesterName: e.target.value })} />
        <TextField label={t("requesterEmail")} value={email} readOnly dir="ltr" className="rtl:[&_input]:text-right" />
        <TextField label={t("requesterDepartment")} value={input.department} readOnly={reviewing} error={errors.department} onChange={(e) => set({ department: e.target.value })} />
        {!reviewing && <SupervisorField value={input.supervisorId} error={errors.supervisorId} onChange={(supervisorId) => set({ supervisorId })} />}
        <TextField
          label={t("linkCount")}
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_LINKS}
          step={1}
          value={input.linkCount}
          error={errors.linkCount}
          onChange={(e) => set({ linkCount: e.target.value })}
        />
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="font-semibold">{t("linkDetails")}</h3>
        {visibleLinks(input).map((link, i) => (
          <fieldset key={i} className="rounded-md border border-line p-3 pt-1">
            <legend className="px-1 text-sm font-medium text-muted">{t("linkN", { n: i + 1 })}</legend>
            <div className="grid items-start gap-3 md:grid-cols-3">
              <TextField label={t("source")} value={link.source} error={errors[`links.${i}.source`]} onChange={(e) => setLink(i, { source: e.target.value })} />
              <TextField label={t("destination")} value={link.destination} error={errors[`links.${i}.destination`]} onChange={(e) => setLink(i, { destination: e.target.value })} />
              <TextField label={t("bandwidth")} value={link.bandwidth} error={errors[`links.${i}.bandwidth`]} onChange={(e) => setLink(i, { bandwidth: e.target.value })} />
            </div>
          </fieldset>
        ))}
      </div>

      {/* The card sits beside the dates on wide screens and right under them on narrow ones. */}
      <div className={`grid gap-6 ${temporary ? "lg:grid-cols-[minmax(0,1fr)_18rem] lg:grid-rows-[auto_1fr]" : ""}`}>
        <div className="grid items-start gap-4 sm:grid-cols-3">
          <SelectField
            label={t("linkType")}
            value={input.linkType}
            options={[
              { value: "permanent", label: t("permanent") },
              { value: "temporary", label: t("temporary") },
            ]}
            onChange={(e) => set({ linkType: e.target.value as RequestInput["linkType"] })}
          />
          {temporary && (
            <>
              <TextField label={t("startDate")} type="date" value={input.startDate} error={errors.startDate} onChange={(e) => set({ startDate: e.target.value })} />
              <TextField label={t("endDate")} type="date" min={input.startDate || undefined} value={input.endDate} error={errors.endDate} onChange={(e) => set({ endDate: e.target.value })} />
            </>
          )}
        </div>

        {temporary && <PrayerTimesCard startDate={input.startDate} endDate={input.endDate} className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start" />}

        <div className="flex min-w-0 flex-col gap-6">
          <TextArea label={t("justification")} value={input.justification} error={errors.justification} onChange={(e) => set({ justification: e.target.value })} />

          <AttachmentsField
            files={input.attachments}
            onAdd={(files) => setInput((prev) => ({ ...prev, attachments: [...prev.attachments, ...files] }))}
            onRemove={reviewing ? undefined : (file) => setInput((prev) => ({ ...prev, attachments: prev.attachments.filter((f) => f.id !== file.id) }))}
          />
        </div>
      </div>
    </div>
  );
}
