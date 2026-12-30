"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Panel } from "@/components/ui/Panel";
import { disableMyAccount } from "@/lib/actions";
import { signOut } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { MessageKey } from "@/lib/messages/en";
import { useBusy } from "@/lib/useBusy";

export function AccountActions() {
  const { t } = useI18n();
  const { busy, run } = useBusy();
  const [confirming, setConfirming] = useState(false);
  const [problem, setProblem] = useState<MessageKey>();

  const remove = () =>
    run(async () => {
      const failed = await disableMyAccount();
      setProblem(failed);
      if (!failed) await signOut();
    });

  return (
    <Panel title={t("account")}>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void signOut()}>{t("signOut")}</Button>
        <Button
          variant="bad"
          onClick={() => {
            setProblem(undefined);
            setConfirming(true);
          }}
        >
          {t("deleteAccount")}
        </Button>
      </div>
      {confirming && (
        <Dialog title={t("deleteAccount")} onClose={() => setConfirming(false)}>
          {problem && <Alert>{t(problem)}</Alert>}
          <p>{t("deleteAccountHelp")}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button onClick={() => setConfirming(false)}>{t("cancel")}</Button>
            <Button variant="bad" disabled={busy} onClick={() => void remove()}>
              {t("deleteAccount")}
            </Button>
          </div>
        </Dialog>
      )}
    </Panel>
  );
}
