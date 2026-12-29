"use client";

import { useState } from "react";
import { RejectionReason } from "@/components/requests/RejectionReason";
import { RequestDetails } from "@/components/requests/RequestDetails";
import { RequestTable } from "@/components/requests/RequestTable";
import { Button } from "@/components/ui/Button";
import { TextArea } from "@/components/ui/Field";
import { Empty, Panel } from "@/components/ui/Panel";
import { runAction } from "@/lib/actions";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/session";
import { notify } from "@/lib/store";
import { keepText } from "@/lib/text";
import type { FoRequest } from "@/lib/types";
import { useBusy } from "@/lib/useBusy";
import { awaitsAction } from "@/lib/workflow";

function AssessmentForm({ request }: { request: FoRequest }) {
  const { t, tx } = useI18n();
  const { busy, run } = useBusy();
  const [text, setText] = useState(tx(request.assessment));
  const [missing, setMissing] = useState(false);

  const decide = (type: "approve" | "reject") => {
    if (!text.trim()) return setMissing(true);
    void run(async () => {
      const problem = await runAction(request.id, { type, comment: keepText(request.assessment, text) });
      notify(t(problem ?? (type === "approve" ? "approvedDone" : "rejectedDone"), { id: request.id }));
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <TextArea label={t("assessment")} hint={t("assessmentHint")} error={missing ? "errAssessment" : undefined} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-prose text-sm text-muted">{t("assessHelp")}</p>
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
  );
}

function CloseForm({ request }: { request: FoRequest }) {
  const { t } = useI18n();
  const { busy, run } = useBusy();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-muted">{t("executeHelp")}</p>
      <Button
        variant="primary"
        className="ms-auto"
        disabled={busy}
        onClick={() =>
          run(async () => {
            const problem = await runAction(request.id, { type: "close" });
            notify(t(problem ?? "closedDone", { id: request.id }));
          })
        }
      >
        {t("closeRequest")}
      </Button>
    </div>
  );
}

export function EngineerWorkspace() {
  const { t } = useI18n();
  const { me, db } = useApp();
  const [selectedId, setSelectedId] = useState("");
  const rows = db.requests.filter((r) => awaitsAction(r, me, db.users));
  const selected = rows.find((r) => r.id === selectedId) ?? rows[0];
  const executing = selected?.status === "execution";

  return (
    <>
      <Panel title={t("myAssigned")} flush>
        {rows.length ? <RequestTable caption={t("myAssigned")} rows={rows} showLinks selectedId={selected?.id} onSelect={setSelectedId} /> : <Empty>{t("noAssigned")}</Empty>}
      </Panel>
      {selected && (
        <Panel key={selected.id} title={t(executing ? "executeRequest" : "assessRequest", { id: selected.id })}>
          <div className="flex flex-col gap-6">
            <RejectionReason request={selected} />
            <RequestDetails request={selected} />
            {executing ? <CloseForm request={selected} /> : <AssessmentForm request={selected} />}
          </div>
        </Panel>
      )}
    </>
  );
}
