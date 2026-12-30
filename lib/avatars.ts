"use client";

import { useEffect, useState } from "react";
import type { MessageKey } from "./messages/en";
import { call, supabase } from "./remote";

const SIZE = 256;
export const MAX_PICTURE_MB = 10;
const bucket = () => supabase().storage.from("avatars");

/** Pictures already loaded in this tab, by where they are stored. */
const loaded = new Map<string, Promise<string | undefined>>();

function load(path: string) {
  let picture = loaded.get(path);
  if (!picture) {
    picture = bucket()
      .download(path)
      .then(({ data }) => {
        if (data) return URL.createObjectURL(data);
        loaded.delete(path);
      });
    loaded.set(path, picture);
  }
  return picture;
}

/** The picture to show, or undefined while it loads or when there is none. */
export function useAvatar(path: string | undefined): string | undefined {
  const [found, setFound] = useState<{ path: string; url?: string }>();
  useEffect(() => {
    if (!path) return;
    let current = true;
    void load(path).then((url) => current && setFound({ path, url }));
    return () => {
      current = false;
    };
  }, [path]);
  return found && found.path === path ? found.url : undefined;
}

/** Cuts the middle square out and makes it small. This also removes hidden details such as the location. */
async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const paper = canvas.getContext("2d")!;
  paper.fillStyle = "#fff";
  paper.fillRect(0, 0, SIZE, SIZE);
  paper.imageSmoothingQuality = "high";
  paper.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  image.close();
  return new Promise((done, failed) => canvas.toBlob((b) => (b ? done(b) : failed(new Error("No picture"))), "image/jpeg", 0.85));
}

/** Uploads a new picture and replaces the old one. Returns the problem, or undefined when it worked. */
export async function changeAvatar(file: File, old: string | undefined): Promise<MessageKey | undefined> {
  if (!/^image\/(jpeg|png)$/.test(file.type)) return "pictureWrongType";
  if (file.size > MAX_PICTURE_MB * 1024 * 1024) return "pictureTooBig";
  let small: Blob;
  try {
    small = await shrink(file);
  } catch {
    return "pictureUnreadable";
  }
  const { data } = await supabase().auth.getSession();
  if (!data.session) return "notAllowedNow";
  const path = `${data.session.user.id}/${crypto.randomUUID()}`;
  const { error } = await bucket().upload(path, small, { contentType: "image/jpeg" });
  if (error) return "pictureFailed";
  return replace(path, old);
}

export const removeAvatar = (old: string) => replace(null, old);

async function replace(path: string | null, old: string | undefined): Promise<MessageKey | undefined> {
  const { problem } = await call("save_avatar", { p_path: path });
  // Whichever picture is not used any more is deleted.
  const unused = problem ? path : old;
  if (unused) await bucket().remove([unused]);
  return problem;
}
