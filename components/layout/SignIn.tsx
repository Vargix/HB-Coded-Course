"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { signOut } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useRemote } from "@/lib/remote";
import { ConnectionState } from "./ConnectionState";
import { PasswordForm } from "./PasswordForm";
import { PageHeader } from "./PageHeader";
import { PublicPage } from "./PublicPage";

export function SignIn() {
  const { t } = useI18n();
  const router = useRouter();
  const { status } = useRemote();

  useEffect(() => {
    if (status === "ready") router.replace("/dashboard");
  }, [status, router]);

  if (status === "loading" || status === "ready" || status === "failed") return <ConnectionState failed={status === "failed"} />;
  const refused = status === "noAccess";
  return (
    <PublicPage>
      <div className="flex flex-col gap-2">
        <PageHeader title={t(refused ? "noAccountTitle" : "signInTitle")} />
        <p className="max-w-prose text-muted">{t(refused ? "noAccountHelp" : "signInHelp")}</p>
      </div>
      {refused ? (
        <div>
          <Button onClick={signOut}>{t("signOut")}</Button>
        </div>
      ) : (
        <PasswordForm />
      )}
    </PublicPage>
  );
}
