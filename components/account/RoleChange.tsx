"use client";

import { useState } from "react";
import { useErrorFocus } from "@/components/requests/useErrorFocus";
import { Button } from "@/components/ui/Button";
import { SelectField, TextArea } from "@/components/ui/Field";
import { Panel } from "@/components/ui/Panel";
import { userTypes } from "@/components/users/userTypes";
import { requestRole } from "@/lib/actions";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/session";
import { notify } from "@/lib/store";
import type { UserType } from "@/lib/types";
import { useBusy } from "@/lib/useBusy";
import { RoleRequestStatus } from "./RoleRequestStatus";
import { findEmpty, type Errors } from "./validate";

const blank = { type: "", reason: "" };

/** Asks the FO Supervisor for a different role, and shows the latest answer. */
export function RoleChange() {
  const { t } = useI18n();
  const { me, db } = useApp();
  const { busy, run } = useBusy();
  const [values, setValues] = useState(blank);
  const [errors, setErrors] = useState<Errors<typeof blank>>({});
  const [attempt, setAttempt] = useState(0);
  const form = useErrorFocus(attempt);
  const latest = db.roleRequests.findLast((r) => r.userId === me.id);

  const send = () =>
    run(async () => {
      const found = findEmpty(values);
      setErrors(found);
      if (Object.keys(found).length) return setAttempt((n) => n + 1);
      const problem = await requestRole(values.type as UserType, values.reason.trim());
      if (!problem) setValues(blank);
      notify(t(problem ?? "roleRequested"));
    });

  return (
    <Panel title={t("roleChange")}>
      <div className="flex flex-col gap-4">
        {latest && <RoleRequestStatus request={latest} />}
        {latest?.status !== "pending" && (
          <form
            ref={form}
            noValidate
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <p className="max-w-prose text-sm text-muted">{t("roleChangeHelp")}</p>
            <SelectField
              className="sm:max-w-sm"
              label={t("newRole")}
              value={values.type}
              error={errors.type}
              onChange={(e) => setValues({ ...values, type: e.target.value })}
              options={[{ value: "", label: t("selectRole") }, ...userTypes.filter((type) => type !== me.type).map((type) => ({ value: type, label: t(`type_${type}`) }))]}
            />
            <TextArea label={t("reason")} maxLength={1000} value={values.reason} error={errors.reason} onChange={(e) => setValues({ ...values, reason: e.target.value })} />
            <div className="flex justify-end">
              <Button type="submit" disabled={busy}>
                {t("sendRequest")}
              </Button>
            </div>
          </form>
        )}
      </div>
    </Panel>
  );
}
