"use client";

import { Blocked } from "@/components/layout/Blocked";
import { PageHeader } from "@/components/layout/PageHeader";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/session";
import { RequestForm } from "./RequestForm";

export function NewRequest() {
  const { t } = useI18n();
  const { me } = useApp();
  if (me.type !== "requester") return <Blocked title={t("noAccess")} help={t("noAccessHelp")} />;
  return (
    <>
      <PageHeader title={t("newRequest")} />
      <RequestForm />
    </>
  );
}
