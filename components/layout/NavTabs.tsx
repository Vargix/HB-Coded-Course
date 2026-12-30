"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import type { MessageKey } from "@/lib/messages/en";
import type { UserType } from "@/lib/types";

const everyone: UserType[] = ["requester", "supervisor", "fo_supervisor", "fo_engineer"];
const tabs: { href: string; label: MessageKey; types: UserType[] }[] = [
  { href: "/dashboard", label: "dashboard", types: everyone },
  { href: "/requests/new", label: "newRequest", types: ["requester"] },
  { href: "/assignments", label: "assignments", types: ["fo_supervisor", "fo_engineer"] },
  { href: "/history", label: "history", types: everyone },
  { href: "/users", label: "users", types: ["fo_supervisor"] },
  { href: "/profile", label: "profile", types: everyone },
];

export function NavTabs({ type }: { type: UserType }) {
  const { t } = useI18n();
  const path = usePathname();
  const isCurrent = (href: string) =>
    path === href || path.startsWith(`${href}/`) || (href === "/dashboard" && path.startsWith("/requests/") && path !== "/requests/new");
  return (
    <nav aria-label={t("mainNav")} className="-mb-px flex overflow-x-auto">
      {tabs
        .filter((tab) => tab.types.includes(type))
        .map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isCurrent(tab.href) ? "page" : undefined}
            className="flex min-h-11 items-center border-b-2 border-transparent px-1 text-sm font-medium min-[22rem]:px-2.5 whitespace-nowrap text-muted -outline-offset-2 hover:text-ink aria-[current=page]:border-accent aria-[current=page]:text-accent sm:px-4 sm:text-base"
          >
            {t(tab.label)}
          </Link>
        ))}
    </nav>
  );
}
