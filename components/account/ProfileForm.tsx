"use client";

import { useState } from "react";
import { useErrorFocus } from "@/components/requests/useErrorFocus";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { Panel } from "@/components/ui/Panel";
import { saveProfile, type UserErrors } from "@/lib/actions";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/session";
import { notify } from "@/lib/store";
import { keepText } from "@/lib/text";
import { useBusy } from "@/lib/useBusy";
import { EmailField } from "./fields";

/** Everything we keep about the person. Name and department can be changed here. */
export function ProfileForm() {
  const { t, tx, formatDate } = useI18n();
  const { me, db } = useApp();
  const { busy, run } = useBusy();
  const [name, setName] = useState(tx(me.name));
  const [department, setDepartment] = useState(me.department);
  const [errors, setErrors] = useState<UserErrors>({});
  const [attempt, setAttempt] = useState(0);
  const form = useErrorFocus(attempt);
  const supervisor = db.supervisors.find((s) => s.id === me.supervisorId);

  const save = () =>
    run(async () => {
      const { errors: found, problem } = await saveProfile(keepText(me.name, name), department.trim());
      setErrors(found);
      if (Object.keys(found).length) return setAttempt((n) => n + 1);
      notify(t(problem ?? "profileSaved"));
    });

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <Panel title={t("myDetails")}>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <TextField label={t("name")} autoComplete="name" maxLength={200} value={name} error={errors.name} onChange={(e) => setName(e.target.value)} />
          <TextField label={t("department")} maxLength={200} value={department} error={errors.department} onChange={(e) => setDepartment(e.target.value)} />
          <EmailField value={me.email} readOnly />
          <TextField label={t("userType")} value={t(`type_${me.type}`)} readOnly />
          {me.type === "requester" && <TextField label={t("supervisor")} value={supervisor ? tx(supervisor.name) : t("nobody")} hint={t("supervisorHint")} readOnly />}
          <TextField label={t("status")} value={t(me.active ? "active" : "inactive")} readOnly />
          <TextField label={t("joined")} value={formatDate(me.joinedAt)} readOnly />
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit" variant="primary" disabled={busy}>
            {t("saveChanges")}
          </Button>
        </div>
      </Panel>
    </form>
  );
}
