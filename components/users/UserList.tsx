"use client";

import { useState } from "react";
import { Blocked } from "@/components/layout/Blocked";
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { SelectField, TextField } from "@/components/ui/Field";
import { Empty, Panel } from "@/components/ui/Panel";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/session";
import { matches } from "@/lib/text";
import { userTypes } from "./userTypes";

export function UserList() {
  const { t, tx } = useI18n();
  const { me, db } = useApp();
  const [term, setTerm] = useState("");
  const [type, setType] = useState("");
  if (me.type !== "fo_supervisor") return <Blocked title={t("noAccess")} help={t("noAccessHelp")} />;

  const search = term.trim().toLowerCase();
  const rows = db.users.filter((u) => (!type || u.type === type) && (!search || matches(u.name, search) || matches(u.email, search)));

  return (
    <>
      <PageHeader title={t("users")}>
        <ButtonLink href="/users/new" variant="primary">
          {t("addUser")}
        </ButtonLink>
      </PageHeader>
      <Panel>
        <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
          <TextField label={t("searchLabel")} type="search" placeholder={t("searchUsers")} value={term} onChange={(e) => setTerm(e.target.value)} />
          <SelectField label={t("userType")} value={type} onChange={(e) => setType(e.target.value)} options={[{ value: "", label: t("allUserTypes") }, ...userTypes.map((u) => ({ value: u, label: t(`type_${u}`) }))]} />
        </div>
      </Panel>
      <Panel flush>
        {rows.length ? (
          <DataTable
            caption={t("users")}
            rows={rows}
            rowKey={(u) => u.id}
            columns={[
              { key: "name", label: t("name"), cell: (u) => <span className="font-medium">{tx(u.name)}</span> },
              { key: "email", label: t("email"), cell: (u) => <bdi>{u.email}</bdi> },
              { key: "type", label: t("userType"), cell: (u) => t(`type_${u.type}`) },
              { key: "supervisor", label: t("supervisor"), cell: (u) => (u.supervisorId ? tx(db.users.find((s) => s.id === u.supervisorId)?.name) : null) },
              { key: "active", label: t("status"), cell: (u) => <span className={u.active ? "text-ok" : "text-muted"}>{t(u.active ? "active" : "inactive")}</span> },
              {
                key: "edit",
                label: t("actions"),
                cell: (u) => (
                  <ButtonLink small className="justify-self-start" href={`/users/${u.id}`} aria-label={t("editName", { name: tx(u.name) })}>
                    {t("edit")}
                  </ButtonLink>
                ),
              },
            ]}
          />
        ) : (
          <Empty>{t("noMatches")}</Empty>
        )}
        <p className="border-t border-line px-4 py-3 text-sm text-muted md:px-5">{t("usersHelp")}</p>
      </Panel>
    </>
  );
}
