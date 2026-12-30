"use client";

import { useRef, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import { changeAvatar, MAX_PICTURE_MB, removeAvatar } from "@/lib/avatars";
import { useI18n } from "@/lib/i18n";
import type { MessageKey } from "@/lib/messages/en";
import { useApp } from "@/lib/session";
import { notify } from "@/lib/store";
import { useBusy } from "@/lib/useBusy";

/** Choose, change or remove the round picture next to your name. */
export function PictureForm() {
  const { t, tx } = useI18n();
  const { me } = useApp();
  const { busy, run } = useBusy();
  const picker = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<MessageKey>();

  const finish = (found: MessageKey | undefined, done: MessageKey) => {
    setProblem(found);
    if (!found) notify(t(done));
  };
  const upload = (file: File | undefined) => {
    if (picker.current) picker.current.value = "";
    if (file) void run(async () => finish(await changeAvatar(file, me.avatar).catch(() => "pictureFailed" as const), "pictureSaved"));
  };
  const remove = (old: string) => void run(async () => finish(await removeAvatar(old).catch(() => "saveFailed" as const), "pictureRemoved"));

  return (
    <Panel title={t("picture")}>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar user={me} name={tx(me.name)} size="lg" />
        <div className="flex min-w-0 grow basis-56 flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy} onClick={() => picker.current?.click()}>
              {t(busy ? "uploading" : me.avatar ? "changePicture" : "uploadPicture")}
            </Button>
            {me.avatar && (
              <Button variant="quiet" disabled={busy} onClick={() => remove(me.avatar!)}>
                {t("removePicture")}
              </Button>
            )}
          </div>
          <p className="text-sm text-muted">{t("pictureHint", { n: MAX_PICTURE_MB })}</p>
          <p role="alert" className="text-sm text-bad">
            {problem && t(problem, { n: MAX_PICTURE_MB })}
          </p>
        </div>
        <input ref={picker} type="file" accept="image/jpeg,image/png" hidden onChange={(e) => upload(e.target.files?.[0])} />
      </div>
    </Panel>
  );
}
