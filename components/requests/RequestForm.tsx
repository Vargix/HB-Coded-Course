"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { saveRequest } from "@/lib/actions";
import { isUploading } from "@/lib/files";
import { useI18n } from "@/lib/i18n";
import { newInput, toInput, validateRequest, type InputErrors } from "@/lib/request-input";
import { useApp } from "@/lib/session";
import { notify } from "@/lib/store";
import { useBusy } from "@/lib/useBusy";
import type { FoRequest } from "@/lib/types";
import { RejectionReason } from "./RejectionReason";
import { RequestFields } from "./RequestFields";
import { useErrorFocus } from "./useErrorFocus";

/** Used for a new request, a saved draft and a returned request. */
export function RequestForm({ request }: { request?: FoRequest }) {
  const { t, lang } = useI18n();
  const { me, db } = useApp();
  const router = useRouter();
  const [input, setInput] = useState(() => {
    const start = request ? toInput(request, lang) : newInput(me, lang);
    // The supervisor chosen earlier may have left since.
    return db.supervisors.some((s) => s.id === start.supervisorId) ? start : { ...start, supervisorId: "" };
  });
  const [date] = useState(() => request?.date ?? new Date().toISOString());
  const [errors, setErrors] = useState<InputErrors>({});
  const [attempt, setAttempt] = useState(0);
  const form = useErrorFocus(attempt);
  const { busy, run } = useBusy();
  const returned = request?.status === "returned";

  const save = (submit: boolean) => {
    const found = submit ? validateRequest(input) : {};
    setErrors(found);
    if (Object.keys(found).length) return setAttempt((n) => n + 1);
    if (isUploading()) return notify(t("waitForFiles"));
    void run(async () => {
      const { id = "", problem } = await saveRequest(input, me, request, submit);
      notify(t(problem ?? (submit ? "requestSubmitted" : "draftSaved"), { id }));
      if (problem !== "saveFailed") router.push("/dashboard");
    });
  };

  return (
    <form
      ref={form}
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        save(true);
      }}
    >
      {request && <RejectionReason request={request} />}
      {Object.keys(errors).length > 0 && <Alert>{t("fixErrors")}</Alert>}
      <Panel>
        <RequestFields input={input} setInput={setInput} errors={errors} serial={request?.id ?? db.nextSerial} date={date} email={request?.requesterEmail ?? me.email} />
      </Panel>
      <div className="flex flex-wrap gap-2 sm:justify-end">
        <ButtonLink href="/dashboard" className="sm:me-auto">
          {t("cancel")}
        </ButtonLink>
        <Button disabled={busy} onClick={() => save(false)}>{t(returned ? "saveChanges" : "saveDraft")}</Button>
        <Button type="submit" variant="primary" disabled={busy}>
          {t(returned ? "submitAgain" : "submitRequest")}
        </Button>
      </div>
    </form>
  );
}
