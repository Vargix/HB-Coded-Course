"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { TextArea } from "@/components/ui/Field";
import { Panel } from "@/components/ui/Panel";
import { reviewRequest } from "@/lib/actions";
import { isUploading } from "@/lib/files";
import { useI18n } from "@/lib/i18n";
import { toInput, validateRequest, type InputErrors } from "@/lib/request-input";
import { notify } from "@/lib/store";
import { useBusy } from "@/lib/useBusy";
import type { FoRequest } from "@/lib/types";
import { RequestFields } from "./RequestFields";
import { useErrorFocus } from "./useErrorFocus";

/** The Requester's Supervisor can change the details, then approve or reject. */
export function ReviewForm({ request }: { request: FoRequest }) {
  const { t, lang } = useI18n();
  const router = useRouter();
  const [input, setInput] = useState(() => toInput(request, lang));
  const [comment, setComment] = useState("");
  const [errors, setErrors] = useState<InputErrors>({});
  const [attempt, setAttempt] = useState(0);
  const form = useErrorFocus(attempt);
  const { busy, run } = useBusy();

  const decide = (decision: "approve" | "reject") => {
    const found = validateRequest(input);
    if (decision === "reject" && !comment.trim()) found.comment = "errComment";
    setErrors(found);
    if (Object.keys(found).length) return setAttempt((n) => n + 1);
    if (isUploading()) return notify(t("waitForFiles"));
    void run(async () => {
      const problem = await reviewRequest(request, input, decision === "approve", comment.trim());
      notify(t(problem ?? (decision === "approve" ? "approvedDone" : "rejectedDone"), { id: request.id }));
      if (problem !== "saveFailed") router.push("/dashboard");
    });
  };

  return (
    <form ref={form} noValidate className="flex flex-col gap-5" onSubmit={(e) => e.preventDefault()}>
      {Object.keys(errors).length > 0 && <Alert>{t("fixErrors")}</Alert>}
      <Panel>
        <RequestFields input={input} setInput={setInput} errors={errors} serial={request.id} date={request.date} email={request.requesterEmail} reviewing />
      </Panel>
      <Panel title={t("decision")}>
        <div className="flex flex-col gap-4">
          <TextArea label={t("comments")} hint={t("commentsHint")} error={errors.comment} value={comment} onChange={(e) => setComment(e.target.value)} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-prose text-sm text-muted">{t("reviewHelp")}</p>
            <div className="ms-auto flex gap-2">
              <Button variant="bad" disabled={busy} onClick={() => decide("reject")}>
                {t("reject")}
              </Button>
              <Button variant="ok" disabled={busy} onClick={() => decide("approve")}>
                {t("approve")}
              </Button>
            </div>
          </div>
        </div>
      </Panel>
    </form>
  );
}
