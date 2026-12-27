"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useI18n } from "@/lib/i18n";
import { useSessionUser } from "@/lib/session";
import { notify, resetDb, signIn, useDb } from "@/lib/store";
import type { UserType } from "@/lib/types";
import { LanguageToggle } from "./LanguageToggle";
import { PageHeader } from "./PageHeader";
import { ThemeToggle } from "./ThemeToggle";

const order: UserType[] = ["requester", "supervisor", "fo_supervisor", "fo_engineer"];

export function SignIn() {
  const { t, tx } = useI18n();
  const router = useRouter();
  const db = useDb();
  const me = useSessionUser();
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (me) router.replace("/dashboard");
  }, [me, router]);

  if (!db || me) return null;
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 md:py-12">
      <div className="flex items-center justify-between gap-3">
        <p className="text-lg font-semibold text-accent">{t("appName")}</p>
        <div className="flex">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <PageHeader title={t("signInTitle")} />
        <p className="max-w-prose text-muted">{t("signInHelp")}</p>
      </div>
      <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
        {order.map((type) => (
          <section key={type} className="flex flex-col gap-2">
            <h2 className="font-semibold">{t(`type_${type}`)}</h2>
            {db.users
              .filter((u) => u.type === type && u.active)
              .map((u) => (
                <button key={u.id} type="button" onClick={() => signIn(u.id)} className="rounded-md border border-line bg-surface px-4 py-3 text-start hover:border-accent hover:bg-info-soft">
                  <span className="block font-medium">{tx(u.name)}</span>
                  <span className="block text-sm break-all text-muted">
                    <bdi>{u.email}</bdi>
                  </span>
                </button>
              ))}
          </section>
        ))}
      </div>
      <div>
        <Button small onClick={() => setConfirming(true)}>
          {t("resetData")}
        </Button>
      </div>
      {confirming && (
        <Dialog title={t("resetData")} onClose={() => setConfirming(false)}>
          <p>{t("resetConfirm")}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button onClick={() => setConfirming(false)}>{t("cancel")}</Button>
            <Button
              variant="bad"
              onClick={() => {
                resetDb();
                setConfirming(false);
                notify(t("resetDone"));
              }}
            >
              {t("resetData")}
            </Button>
          </div>
        </Dialog>
      )}
    </main>
  );
}
