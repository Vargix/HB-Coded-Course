"use client";

import { SelectField } from "@/components/ui/Field";
import { useI18n } from "@/lib/i18n";
import type { MessageKey } from "@/lib/messages/en";
import { useApp } from "@/lib/session";

/** The requester chooses which active supervisor reviews the request. */
export function SupervisorField({ value, error, onChange }: { value: string; error?: MessageKey; onChange: (id: string) => void }) {
  const { t, tx } = useI18n();
  const { db } = useApp();
  return (
    <SelectField
      label={t("type_supervisor")}
      value={value}
      error={error}
      hint={db.supervisors.length ? undefined : t("noSupervisors")}
      onChange={(e) => onChange(e.target.value)}
      options={[{ value: "", label: t("selectSupervisor") }, ...db.supervisors.map((s) => ({ value: s.id, label: tx(s.name) }))]}
    />
  );
}
