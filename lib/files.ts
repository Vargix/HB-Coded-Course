"use client";

import { fileType } from "./fileTypes";
import { supabase } from "./remote";
import type { Attachment } from "./types";

export const MAX_FILE_MB = 10;

const bucket = () => supabase().storage.from("attachments");

let running = 0;
/** True while a file is still being sent. */
export const isUploading = () => running > 0;

/** Sends a file to private storage. It joins the request when the request is saved. */
export async function storeFile(file: File): Promise<Attachment> {
  running++;
  try {
    const { data } = await supabase().auth.getSession();
    if (!data.session) throw new Error("Not signed in");
    const id = crypto.randomUUID();
    const path = `${data.session.user.id}/${id}`;
    // Some computers do not know the type of Word and Excel files, so it is set from the name.
    const { error } = await bucket().upload(path, new File([file], file.name, { type: fileType(file.name) }));
    if (error) throw error;
    return { id, name: file.name, size: file.size, path };
  } finally {
    running--;
  }
}

/** Downloads a stored file. Returns false when it cannot be read. */
export async function downloadFile(a: Attachment): Promise<boolean> {
  const { data } = await bucket().download(a.path);
  if (!data) return false;
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = a.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}
