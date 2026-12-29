"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { Panel } from "@/components/ui/Panel";
import { signIn } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { MessageKey } from "@/lib/messages/en";
import { useBusy } from "@/lib/useBusy";

export function PasswordForm() {
  const { t } = useI18n();
  const { busy, run } = useBusy();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: MessageKey; password?: MessageKey; form?: MessageKey }>({});

  const submit = () =>
    run(async () => {
      const missing = { email: email.trim() ? undefined : ("errRequired" as const), password: password ? undefined : ("errRequired" as const) };
      setErrors(missing);
      if (missing.email || missing.password) return;
      const problem = await signIn(email.trim().toLowerCase(), password);
      if (problem) setErrors({ form: problem });
    });

  return (
    <form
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
          <TextField label={t("email")} type="email" autoComplete="username" dir="ltr" className="rtl:[&_input]:text-right" value={email} error={errors.email} onChange={(e) => setEmail(e.target.value)} />
          <TextField label={t("password")} type="password" autoComplete="current-password" dir="ltr" className="rtl:[&_input]:text-right" value={password} error={errors.password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" variant="primary" disabled={busy}>
            {t(busy ? "signingIn" : "signIn")}
          </Button>
        </div>
      </Panel>
    </form>
  );
}
