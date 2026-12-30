"use client";

import { useState } from "react";
import { useErrorFocus } from "@/components/requests/useErrorFocus";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { Panel } from "@/components/ui/Panel";
import { MIN_PASSWORD, signUp } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useBusy } from "@/lib/useBusy";
import { EmailField, PasswordField } from "./fields";
import { findEmpty, isEmail, passwordProblem, type Errors } from "./validate";

const blank = { name: "", email: "", department: "", password: "", repeat: "" };

function check(values: typeof blank): Errors<typeof blank> {
  const errors = findEmpty(values);
  if (!errors.email && !isEmail(values.email)) errors.email = "errEmail";
  errors.password ??= passwordProblem(values.password);
  if (!errors.repeat && values.repeat !== values.password) errors.repeat = "errRepeat";
  return errors;
}

export function SignUpForm() {
  const { t } = useI18n();
  const { busy, run } = useBusy();
  const [values, setValues] = useState(blank);
  const [errors, setErrors] = useState<Errors<typeof blank>>({});
  const [attempt, setAttempt] = useState(0);
  const form = useErrorFocus(attempt);
  const set = (patch: Partial<typeof blank>) => setValues((prev) => ({ ...prev, ...patch }));

  const submit = () =>
    run(async () => {
      const found = check(values);
      setErrors(found);
      if (Object.values(found).some(Boolean)) return setAttempt((n) => n + 1);
      const problem = await signUp({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        department: values.department.trim(),
        password: values.password,
      });
      if (problem) setErrors({ form: problem });
    });

  return (
    <form
      ref={form}
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      {errors.form && <Alert>{t(errors.form)}</Alert>}
      <Panel>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <TextField label={t("name")} autoComplete="name" maxLength={200} value={values.name} error={errors.name} onChange={(e) => set({ name: e.target.value })} />
          <TextField label={t("department")} maxLength={200} value={values.department} error={errors.department} onChange={(e) => set({ department: e.target.value })} />
          <div className="sm:col-span-2">
            <EmailField autoComplete="username" maxLength={250} value={values.email} error={errors.email} onText={(email) => set({ email })} />
          </div>
          <PasswordField autoComplete="new-password" hint={t("passwordHint", { n: MIN_PASSWORD })} value={values.password} error={errors.password} onText={(password) => set({ password })} />
          <PasswordField label={t("repeatPassword")} autoComplete="new-password" value={values.repeat} error={errors.repeat} onText={(repeat) => set({ repeat })} />
          <Button type="submit" variant="primary" className="sm:col-span-2" disabled={busy}>
            {t(busy ? "signingUp" : "signUp")}
          </Button>
        </div>
      </Panel>
    </form>
  );
}
