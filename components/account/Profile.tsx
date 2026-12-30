"use client";

import { PageHeader } from "@/components/layout/PageHeader";
import { useI18n } from "@/lib/i18n";
import { AccountActions } from "./AccountActions";
import { PasswordChange } from "./PasswordChange";
import { PictureForm } from "./PictureForm";
import { ProfileForm } from "./ProfileForm";
import { RoleChange } from "./RoleChange";

export function Profile() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader title={t("profile")} />
      <PictureForm />
      <ProfileForm />
      <RoleChange />
      <PasswordChange />
      <AccountActions />
    </>
  );
}
