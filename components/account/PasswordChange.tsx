"use client";

import { useState } from "react";
import { useErrorFocus } from "@/components/requests/useErrorFocus";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { changePassword, MIN_PASSWORD } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/session";
import { notify } from "@/lib/store";
import { useBusy } from "@/lib/useBusy";
import { PasswordField } from "./fields";
import { findEmpty, passwordProblem, type Errors } from "./validate";

const blank = { current: "", next: "", repeat: "" };

export function PasswordChange() {
  const { t } = useI18n();
  const { me } = useApp();
  const { busy, run } = useBusy();
  const [values, setValues] = useState(blank);
  const [errors, setErrors] = useState<Errors<typeof blank>>({});
  const [attempt, setAttempt] = useState(0);
  const form = useErrorFocus(attempt);
  const set = (patch: Partial<typeof blank>) => setValues((prev) => ({ ...prev, ...patch }));

  const save = () =>
    run(async () => {
      const found = findEmpty(values);
      found.next ??= passwordProblem(values.next);
      if (!found.repeat && values.repeat !== values.next) found.repeat = "errRepeat";
      if (!Object.values(found).some(Boolean)) {
        const failed = await changePassword(me.email, values.current, values.next);
        if (!failed) {
          setErrors({});
          setValues(blank);
          return notify(t("passwordSaved"));
        }
        found[failed.field] = failed.problem;
      }
      setErrors(found);
      setAttempt((n) => n + 1);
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
      <Panel title={t("changePassword")}>
        {/* Lets a password manager know whose password this is. */}
        <input type="text" name="username" autoComplete="username" value={me.email} readOnly hidden />
        <div className="grid items-start gap-4 sm:grid-cols-3">
          <PasswordField label={t("currentPassword")} autoComplete="current-password" value={values.current} error={errors.current} onText={(current) => set({ current })} />
          <PasswordField label={t("newPassword")} autoComplete="new-password" hint={t("passwordHint", { n: MIN_PASSWORD })} value={values.next} error={errors.next} onText={(next) => set({ next })} />
          <PasswordField label={t("repeatPassword")} autoComplete="new-password" value={values.repeat} error={errors.repeat} onText={(repeat) => set({ repeat })} />
        </div>
        <div className="mt-5 flex justify-end">
          <Button type="submit" disabled={busy}>
            {t("changePassword")}
          </Button>
        </div>
      </Panel>
    </form>
  );
}
