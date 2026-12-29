"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useI18n } from "@/lib/i18n";
import { chooseUser, useRemote } from "@/lib/remote";
import type { UserType } from "@/lib/types";
import { ConnectionState } from "./ConnectionState";
import { PageHeader } from "./PageHeader";
import { PersonButton } from "./PersonButton";
import { PublicPage } from "./PublicPage";

const order: UserType[] = ["requester", "supervisor", "fo_supervisor", "fo_engineer"];

/** The first screen: pick a made-up person to use the website as. */
export function ChooseUser() {
  const { t } = useI18n();
  const router = useRouter();
  const { status, people } = useRemote();

  useEffect(() => {
    if (status === "ready") router.replace("/dashboard");
  }, [status, router]);

  if (status !== "choosing") return <ConnectionState failed={status === "failed"} />;
  return (
    <PublicPage>
      <div className="flex flex-col gap-2">
        <PageHeader title={t("chooseTitle")} />
        <p className="max-w-prose text-muted">{t("chooseHelp")}</p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        {order.map((type) => (
          <section key={type} className="flex min-w-0 flex-col gap-2">
            <h2 className="font-semibold">{t(`type_${type}`)}</h2>
            {people
              .filter((p) => p.type === type)
              .map((p) => (
                <PersonButton key={p.id} person={p} onChoose={() => chooseUser(p.id)} />
              ))}
          </section>
        ))}
      </div>
    </PublicPage>
  );
}
