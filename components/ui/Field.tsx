"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import type { MessageKey } from "@/lib/messages/en";

type Common = { label: string; error?: MessageKey; hint?: string; className?: string };

const control =
  "w-full min-w-0 rounded-md border bg-surface px-3 text-ink placeholder:text-muted [&[readonly]]:bg-sunken [&[readonly]]:text-muted";
const border = (error?: MessageKey) => (error ? "border-bad" : "border-field");

function Wrapper({ id, label, error, hint, className = "", children }: Common & { id: string; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {(error || hint) && (
        <p id={`${id}-note`} className={`text-sm ${error ? "text-bad" : "text-muted"}`}>
          {error ? t(error) : hint}
        </p>
      )}
    </div>
  );
}

const describe = (id: string, { error, hint }: Common) => ({
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error || hint ? `${id}-note` : undefined,
});

export function TextField({ label, error, hint, className, ...rest }: Common & ComponentProps<"input">) {
  const id = useId();
  const common = { label, error, hint, className };
  return (
    <Wrapper id={id} {...common}>
      <input id={id} className={`h-11 ${control} ${border(error)}`} {...describe(id, common)} {...rest} />
    </Wrapper>
  );
}

export function TextArea({ label, error, hint, className, ...rest }: Common & ComponentProps<"textarea">) {
  const id = useId();
  const common = { label, error, hint, className };
  return (
    <Wrapper id={id} {...common}>
      <textarea id={id} rows={4} className={`py-2 ${control} ${border(error)}`} {...describe(id, common)} {...rest} />
    </Wrapper>
  );
}

export type Option = { value: string; label: string };

export function SelectField({ label, error, hint, className, options, ...rest }: Common & { options: Option[] } & ComponentProps<"select">) {
  const id = useId();
  const common = { label, error, hint, className };
  return (
    <Wrapper id={id} {...common}>
      <Select id={id} options={options} invalid={!!error} {...describe(id, common)} {...rest} />
    </Wrapper>
  );
}

/** A select without a visible label. Give it an aria-label. */
export function Select({ options, invalid, className = "", ...rest }: { options: Option[]; invalid?: boolean } & ComponentProps<"select">) {
  return (
    <select className={`h-11 ${control} ${invalid ? "border-bad" : "border-field"} ${className}`} {...rest}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
