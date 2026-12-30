"use client";

import type { ComponentProps } from "react";
import { TextField } from "@/components/ui/Field";
import { useI18n } from "@/lib/i18n";

type Props = Omit<ComponentProps<typeof TextField>, "label" | "onChange"> & { label?: string; onText?: (value: string) => void };

// Email and passwords are always typed left to right, also on the Arabic screen.
const latin = "rtl:[&_input]:text-right";

export function EmailField({ label, onText, ...rest }: Props) {
  const { t } = useI18n();
  return <TextField type="email" dir="ltr" className={latin} label={label ?? t("email")} onChange={(e) => onText?.(e.target.value)} {...rest} />;
}

export function PasswordField({ label, onText, ...rest }: Props) {
  const { t } = useI18n();
  return <TextField type="password" dir="ltr" className={latin} label={label ?? t("password")} onChange={(e) => onText?.(e.target.value)} {...rest} />;
}
