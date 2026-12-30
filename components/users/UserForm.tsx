"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EmailField } from "@/components/account/fields";
import { Blocked } from "@/components/layout/Blocked";
import { PageHeader } from "@/components/layout/PageHeader";
import { useErrorFocus } from "@/components/requests/useErrorFocus";
import { Button, ButtonLink } from "@/components/ui/Button";
import { SelectField, TextField } from "@/components/ui/Field";
import { Panel } from "@/components/ui/Panel";
import { saveUser, type UserErrors } from "@/lib/actions";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/session";
import { notify } from "@/lib/store";
import { useBusy } from "@/lib/useBusy";
import { keepText } from "@/lib/text";
import type { User, UserType } from "@/lib/types";
import { userTypes } from "./userTypes";

function Form({ user }: { user: User }) {
  const { t, tx } = useI18n();
  const { busy, run } = useBusy();
  const router = useRouter();
  const [name, setName] = useState(tx(user.name));
  const [department, setDepartment] = useState(user.department);
  const [type, setType] = useState<UserType>(user.type);
  const [active, setActive] = useState(user.active);
  const [errors, setErrors] = useState<UserErrors>({});
  const [attempt, setAttempt] = useState(0);
  const form = useErrorFocus(attempt);

  const save = () =>
    run(async () => {
      const { errors: found, problem } = await saveUser({
        id: user.id,
        name: keepText(user.name, name),
        department: department.trim(),
        type,
        active,
      });
      setErrors(found);
      if (problem) return notify(t(problem));
      if (Object.keys(found).length) return setAttempt((n) => n + 1);
      notify(t("userSaved", { name: name.trim() }));
      router.push("/users");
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
      <Panel>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <TextField label={t("name")} value={name} error={errors.name} onChange={(e) => setName(e.target.value)} />
          <EmailField value={user.email} readOnly />
          <TextField label={t("department")} maxLength={200} value={department} error={errors.department} onChange={(e) => setDepartment(e.target.value)} />
          <SelectField label={t("userType")} value={type} error={errors.type} onChange={(e) => setType(e.target.value as UserType)} options={userTypes.map((u) => ({ value: u, label: t(`type_${u}`) }))} />
          <SelectField
            label={t("status")}
            value={active ? "active" : "inactive"}
            error={errors.active}
            onChange={(e) => setActive(e.target.value === "active")}
            options={[
              { value: "active", label: t("active") },
              { value: "inactive", label: t("inactive") },
            ]}
          />
        </div>
        <p className="mt-5 max-w-prose text-sm text-muted">{t("userFormHelp")}</p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <ButtonLink href="/users">{t("cancel")}</ButtonLink>
          <Button type="submit" variant="primary" disabled={busy}>
            {t("saveUser")}
          </Button>
        </div>
      </Panel>
    </form>
  );
}

/** Edits one user. People add themselves by signing up. */
export function UserForm({ id }: { id: string }) {
  const { t } = useI18n();
  const { me, db } = useApp();
  const user = db.users.find((u) => u.id === id);
  if (me.type !== "fo_supervisor") return <Blocked title={t("noAccess")} help={t("noAccessHelp")} />;
  if (!user) return <Blocked title={t("userNotFound")} />;
  return (
    <>
      <PageHeader title={t("editUser")} />
      <Form key={id} user={user} />
    </>
  );
}
