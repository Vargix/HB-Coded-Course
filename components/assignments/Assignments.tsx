"use client";

import { Blocked } from "@/components/layout/Blocked";
import { PageHeader } from "@/components/layout/PageHeader";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/session";
import { ApprovalTable } from "./ApprovalTable";
import { AssignTable } from "./AssignTable";
import { EngineerWorkspace } from "./EngineerWorkspace";

export function Assignments() {
  const { t } = useI18n();
  const { me } = useApp();
  if (me.type !== "fo_supervisor" && me.type !== "fo_engineer") return <Blocked title={t("noAccess")} help={t("noAccessHelp")} />;
  return (
    <>
      <PageHeader title={t("assignments")} />
      {me.type === "fo_engineer" ? (
        <EngineerWorkspace />
      ) : (
        <>
          <AssignTable />
          <ApprovalTable />
        </>
      )}
    </>
  );
}
