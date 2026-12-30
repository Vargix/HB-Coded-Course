"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { Dialog } from "@/components/ui/Dialog";
import { TextArea } from "@/components/ui/Field";
import { Empty, Panel } from "@/components/ui/Panel";
import { Person } from "@/components/users/Person";
import { runAction } from "@/lib/actions";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/session";
import { notify } from "@/lib/store";
import { useBusy } from "@/lib/useBusy";
import type { FoRequest } from "@/lib/types";

function RejectDialog({ request, busy, onReject, onClose }: { request: FoRequest; busy: boolean; onReject: (comment: string) => void; onClose: () => void }) {
  const { t } = useI18n();
  const [comment, setComment] = useState("");
  const [missing, setMissing] = useState(false);
  return (
    <Dialog title={t("rejectRequest", { id: request.id })} onClose={onClose}>
      <TextArea label={t("rejectedBecause")} value={comment} error={missing ? "errComment" : undefined} onChange={(e) => setComment(e.target.value)} />
      <div className="flex justify-end gap-2">
        <Button onClick={onClose}>{t("cancel")}</Button>
        <Button variant="bad" disabled={busy} onClick={() => (comment.trim() ? onReject(comment.trim()) : setMissing(true))}>
          {t("reject")}
        </Button>
      </div>
    </Dialog>
  );
}

export function ApprovalTable() {
  const { t, tx } = useI18n();
  const { db } = useApp();
  const { busy, run } = useBusy();
  const [open, setOpen] = useState<{ id: string; mode: "view" | "reject" } | null>(null);
  const rows = db.requests.filter((r) => r.status === "fo_approval");
  const current = rows.find((r) => r.id === open?.id);
  const close = () => setOpen(null);

  const decide = (id: string, reason?: string) =>
    run(async () => {
      const problem = await runAction(id, reason ? { type: "reject", comment: reason } : { type: "approve" });
      // Keep the written reason when it could not be saved.
      if (problem !== "saveFailed") close();
      notify(t(problem ?? (reason ? "rejectedDone" : "approvedDone"), { id }));
    });

  return (
    <Panel title={t("waitingApproval")} flush>
      {rows.length ? (
        <>
          <DataTable
            caption={t("waitingApproval")}
            rows={rows}
            rowKey={(r) => r.id}
            columns={[
              {
                key: "id",
                label: t("requestNo"),
                cell: (r) => (
                  <Link href={`/requests/${r.id}`} className="font-medium text-accent hover:underline">
                    <bdi>{r.id}</bdi>
                  </Link>
                ),
              },
              { key: "engineer", label: t("type_fo_engineer"), cell: (r) => <Person id={r.engineerId} /> },
              {
                key: "assessment",
                label: t("assessment"),
                cell: (r) => (
                  <Button small className="justify-self-start" onClick={() => setOpen({ id: r.id, mode: "view" })}>
                    {t("viewAssessment")}
                  </Button>
                ),
              },
              {
                key: "decision",
                label: t("decision"),
                cell: (r) => (
                  <div className="flex flex-wrap gap-2">
                    <Button small variant="ok" disabled={busy} onClick={() => decide(r.id)}>
                      {t("approve")}
                    </Button>
                    <Button small variant="bad" onClick={() => setOpen({ id: r.id, mode: "reject" })}>
                      {t("reject")}
                    </Button>
                  </div>
                ),
              },
            ]}
          />
          <p className="border-t border-line px-4 py-3 text-sm text-muted md:px-5">{t("approvalHelp")}</p>
        </>
      ) : (
        <Empty>{t("noneToApprove")}</Empty>
      )}
      {current && open?.mode === "view" && (
        <Dialog title={t("assessmentOf", { id: current.id })} onClose={close}>
          <p className="break-words whitespace-pre-line">{tx(current.assessment)}</p>
          <div className="flex justify-end">
            <Button onClick={close}>{t("close")}</Button>
          </div>
        </Dialog>
      )}
      {current && open?.mode === "reject" && <RejectDialog request={current} busy={busy} onClose={close} onReject={(reason) => decide(current.id, reason)} />}
    </Panel>
  );
}
