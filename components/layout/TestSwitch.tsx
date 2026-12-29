"use client";

import { useRouter } from "next/navigation";
import { useId } from "react";
import { Select } from "@/components/ui/Field";
import { actAs } from "@/lib/actions";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/session";
import { notify } from "@/lib/store";
import { useBusy } from "@/lib/useBusy";

/** Lets a tester act as any made-up person. Only shown to testers. */
export function TestSwitch() {
  const { t, tx } = useI18n();
  const { db } = useApp();
  const router = useRouter();
  const id = useId();
  const { busy, run } = useBusy();
  if (!db.testUsers) return null;

  const change = (userId: string) =>
    run(async () => {
      const problem = await actAs(userId || null);
      if (problem) notify(t(problem));
      else router.push("/dashboard");
    });

  return (
    <div className="border-b border-line bg-info-soft">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 md:px-6">
        <label htmlFor={id} className="text-sm font-medium">
          {t("testAs")}
        </label>
        <Select
          id={id}
          className="max-w-sm grow basis-48"
          disabled={busy}
          value={db.actingAs ?? ""}
          onChange={(e) => void change(e.target.value)}
          options={[{ value: "", label: t("testMyself") }, ...db.testUsers.map((u) => ({ value: u.id, label: `${tx(u.name)} (${t(`type_${u.type}`)})` }))]}
        />
      </div>
    </div>
  );
}
