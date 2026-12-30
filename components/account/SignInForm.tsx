"use client";

import { useState } from "react";
import { useErrorFocus } from "@/components/requests/useErrorFocus";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { signIn } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useBusy } from "@/lib/useBusy";
import { EmailField, PasswordField } from "./fields";
import { findEmpty, type Errors } from "./validate";

const blank = { email: "", password: "" };

export function SignInForm() {
  const { t } = useI18n();
  const { busy, run } = useBusy();
  const [values, setValues] = useState(blank);
  const [errors, setErrors] = useState<Errors<typeof blank>>({});
  const [attempt, setAttempt] = useState(0);
  const form = useErrorFocus(attempt);
  const set = (patch: Partial<typeof blank>) => setValues((prev) => ({ ...prev, ...patch }));

  const submit = () =>
    run(async () => {
      const found = findEmpty(values);
      setErrors(found);
      if (Object.keys(found).length) return setAttempt((n) => n + 1);
      const problem = await signIn(values.email.trim().toLowerCase(), values.password);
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
        <div className="flex flex-col gap-4">
          <EmailField autoComplete="username" value={values.email} error={errors.email} onText={(email) => set({ email })} />
          <PasswordField autoComplete="current-password" value={values.password} error={errors.password} onText={(password) => set({ password })} />
          <Button type="submit" variant="primary" disabled={busy}>
            {t(busy ? "signingIn" : "signIn")}
          </Button>
        </div>
      </Panel>
    </form>
  );
}
