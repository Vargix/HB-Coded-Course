"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { downloadFile, MAX_FILE_MB, storeFile } from "@/lib/files";
import { acceptedFiles, fileType } from "@/lib/fileTypes";
import { useI18n } from "@/lib/i18n";
import { notify } from "@/lib/store";
import { useBusy } from "@/lib/useBusy";
import type { Attachment } from "@/lib/types";

const readableSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

export function AttachmentList({ files, onRemove }: { files: Attachment[]; onRemove?: (file: Attachment) => void }) {
  const { t } = useI18n();
  const download = async (f: Attachment) => {
    const found = await downloadFile(f).catch(() => false);
    if (!found) notify(t("fileMissing", { name: f.name }));
  };
  if (!files.length) return <p className="text-muted">{t("noAttachments")}</p>;
  return (
    <ul className="flex flex-col gap-2">
      {files.map((f) => (
        <li key={f.id} className="flex items-center gap-2 rounded-md bg-sunken ps-3">
          <Icon name="file" />
          <button type="button" aria-label={t("downloadFile", { name: f.name })} onClick={() => download(f)} className="min-h-11 min-w-0 grow truncate text-start text-accent hover:underline">
            <bdi>{f.name}</bdi>
          </button>
          <bdi className="pe-3 text-sm whitespace-nowrap text-muted">{readableSize(f.size)}</bdi>
          {onRemove && (
            <Button variant="quiet" className="w-11 px-0!" aria-label={t("removeFile", { name: f.name })} onClick={() => onRemove(f)}>
              <Icon name="close" />
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}

type FieldProps = { files: Attachment[]; onAdd: (files: Attachment[]) => void; onRemove?: (file: Attachment) => void };

export function AttachmentsField({ files, onAdd, onRemove }: FieldProps) {
  const { t } = useI18n();
  const picker = useRef<HTMLInputElement>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const { busy, run } = useBusy();

  const add = async (list: FileList | null) => {
    const added: Attachment[] = [];
    const failed: string[] = [];
    for (const file of Array.from(list ?? [])) {
      if (!fileType(file.name)) {
        failed.push(t("fileWrongType", { name: file.name }));
        continue;
      }
      if (file.size > MAX_FILE_MB * 1024 * 1024) {
        failed.push(t("fileTooBig", { name: file.name, n: MAX_FILE_MB }));
        continue;
      }
      try {
        added.push(await storeFile(file));
      } catch {
        failed.push(t("fileFailed", { name: file.name }));
      }
    }
    setProblems(failed);
    if (added.length) onAdd(added);
    if (picker.current) picker.current.value = "";
  };

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">{t("attachments")}</h3>
      {files.length > 0 && <AttachmentList files={files} onRemove={onRemove} />}
      <div className="flex flex-wrap items-center gap-3 rounded-md border border-dashed border-field p-3">
        <Button small disabled={busy} onClick={() => picker.current?.click()}>
          {t(busy ? "uploading" : "addFiles")}
        </Button>
        <p className="text-sm text-muted">{t("fileHint", { n: MAX_FILE_MB })}</p>
        <input ref={picker} type="file" accept={acceptedFiles} multiple hidden onChange={(e) => run(() => add(e.target.files))} />
      </div>
      <div role="alert" className="text-sm text-bad">
        {problems.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    </div>
  );
}
