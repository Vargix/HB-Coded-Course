"use client";

import { useAvatar } from "@/lib/avatars";
import { initials } from "@/lib/initials";
import type { User } from "@/lib/types";
import { CatPicture } from "./CatPicture";

const sizes = { sm: "size-7 text-[0.6875rem]", md: "size-7 text-[0.6875rem] sm:size-9 sm:text-sm", lg: "size-20 text-2xl" };

type Props = { user?: Pick<User, "type" | "avatar">; name: string; size?: keyof typeof sizes };

/** A small round picture. Without one it shows a cat for FO Supervisors and initials for everyone else. */
export function Avatar({ user, name, size = "sm" }: Props) {
  const url = useAvatar(user?.avatar);
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-info-soft leading-none font-semibold text-info select-none ${sizes[size]}`}>
      {url ? (
        // A picture from private storage, which next/image cannot read.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="size-full object-cover" />
      ) : user?.type === "fo_supervisor" && !user.avatar ? (
        <CatPicture />
      ) : (
        initials(name)
      )}
    </span>
  );
}
