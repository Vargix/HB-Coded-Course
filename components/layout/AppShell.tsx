"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, type ReactNode } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { signOut } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useRemote } from "@/lib/remote";
import { SessionContext } from "@/lib/session";
import { ConnectionState } from "./ConnectionState";
import { LanguageToggle } from "./LanguageToggle";
import { NavTabs } from "./NavTabs";
import { ThemeToggle } from "./ThemeToggle";

export function AppShell({ children }: { children: ReactNode }) {
  const { t, tx } = useI18n();
  const router = useRouter();
  const { status, data: db } = useRemote();
  const me = db?.users.find((u) => u.id === db.meId);

  useEffect(() => {
    if (status === "signedOut" || status === "noAccess") router.replace("/");
  }, [status, router]);

  const session = useMemo(() => (me && db ? { me, db } : null), [me, db]);
  if (!session || !me) return <ConnectionState failed={status === "failed"} />;

  return (
    <SessionContext value={session}>
      <a href="#content" className="sr-only z-50 rounded bg-surface p-3 focus:not-sr-only focus:absolute">
        {t("skipToContent")}
      </a>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 py-1">
            <p className="text-lg font-semibold">{t("appName")}</p>
            <div className="flex min-w-0 grow items-center justify-end gap-1">
              <div className="me-auto flex min-w-0 items-center gap-1.5 text-sm sm:gap-2.5 sm:me-3 sm:ms-auto">
                <Avatar user={me} name={tx(me.name)} size="md" />
                <p className="min-w-0">
                  <span className="block font-medium wrap-anywhere">{tx(me.name)}</span>
                  <span className="block text-muted">{t(`type_${me.type}`)}</span>
                </p>
              </div>
              <LanguageToggle />
              <ThemeToggle />
              <Button variant="quiet" className="w-11 px-0!" aria-label={t("signOut")} title={t("signOut")} onClick={() => void signOut()}>
                <Icon name="signOut" className="size-5 rtl:-scale-x-100" />
              </Button>
            </div>
          </div>
          <NavTabs type={me.type} />
        </div>
      </header>
      <main id="content" className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-6 md:px-6 md:py-8">
        {children}
      </main>
    </SessionContext>
  );
}
