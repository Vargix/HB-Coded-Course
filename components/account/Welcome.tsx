"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ConnectionState } from "@/components/layout/ConnectionState";
import { PageHeader } from "@/components/layout/PageHeader";
import { PublicPage } from "@/components/layout/PublicPage";
import { Button } from "@/components/ui/Button";
import { signOut } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useRemote } from "@/lib/remote";
import { ModeSwitch, type Mode } from "./ModeSwitch";
import { SignInForm } from "./SignInForm";
import { SignUpForm } from "./SignUpForm";

/** The first screen. No other screen opens before signing in here. */
export function Welcome() {
  const { t } = useI18n();
  const router = useRouter();
  const { status } = useRemote();
  const [mode, setMode] = useState<Mode>("signIn");

  useEffect(() => {
    if (status === "ready") router.replace("/dashboard");
  }, [status, router]);

  if (status === "noAccess") {
    return (
      <PublicPage>
        <PageHeader title={t("disabledTitle")} />
        <p className="max-w-prose text-muted">{t("disabledHelp")}</p>
        <div>
          <Button onClick={() => void signOut()}>{t("signOut")}</Button>
        </div>
      </PublicPage>
    );
  }
  if (status !== "signedOut") return <ConnectionState failed={status === "failed"} />;
  return (
    <PublicPage>
      <ModeSwitch mode={mode} onChange={setMode} />
      <div className="flex flex-col gap-2">
        <PageHeader title={t(mode)} />
        <p className="max-w-prose text-muted">{t(mode === "signIn" ? "signInHelp" : "signUpHelp")}</p>
      </div>
      {mode === "signIn" ? <SignInForm /> : <SignUpForm />}
    </PublicPage>
  );
}
