"use client";

import { Blocked } from "@/components/layout/Blocked";
import { PageHeader } from "@/components/layout/PageHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { useI18n } from "@/lib/i18n";
import { useApp } from "@/lib/session";
import { awaitsAction, canView } from "@/lib/workflow";
import { ActivityLog } from "./ActivityLog";
import { ProgressTracker } from "./ProgressTracker";
import { RejectionReason } from "./RejectionReason";
import { RequestDetails } from "./RequestDetails";
import { RequestForm } from "./RequestForm";
import { ReviewForm } from "./ReviewForm";

/** Shows one request. What you can do depends on your user type and the status. */
export function RequestScreen({ id, editing }: { id: string; editing?: boolean }) {
  const { t } = useI18n();
  const { me, db } = useApp();
  const request = db.requests.find((r) => r.id === id);
  if (!request || !canView(request, me, db.users)) return <Blocked title={t("notFound")} help={t("notFoundHelp")} />;

  const myTurn = awaitsAction(request, me, db.users);

  if (myTurn && me.type === "supervisor") {
    return (
      <>
        <PageHeader title={t("reviewTitle", { id })} />
        <ReviewForm key={id} request={request} />
        <Panel title={t("activity")} flush>
          <ActivityLog request={request} />
        </Panel>
      </>
    );
  }
  if (myTurn && me.type === "requester" && editing) {
    return (
      <>
        <PageHeader title={t("editRequest", { id })} />
        <RequestForm key={id} request={request} />
      </>
    );
  }
  return (
    <>
      <PageHeader title={t("requestTitle", { id })}>
        {myTurn && me.type === "requester" && (
          <ButtonLink variant="primary" href={`/requests/${id}/edit`}>
            {t(request.status === "draft" ? "continueDraft" : "amendRequest")}
          </ButtonLink>
        )}
        {myTurn && me.type !== "requester" && (
          <ButtonLink variant="primary" href="/assignments">
            {t("openAssignments")}
          </ButtonLink>
        )}
      </PageHeader>
      <RejectionReason request={request} />
      <Panel title={t("status")}>
        <ProgressTracker status={request.status} />
      </Panel>
      <Panel title={t("requestDetails")}>
        <RequestDetails request={request} />
      </Panel>
      <Panel title={t("activity")} flush>
        <ActivityLog request={request} />
      </Panel>
    </>
  );
}
