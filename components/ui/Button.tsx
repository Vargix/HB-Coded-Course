import Link from "next/link";
import type { ComponentProps } from "react";

const variants = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  secondary: "border border-field bg-surface text-ink hover:bg-sunken",
  ok: "border border-ok bg-ok-soft text-ok hover:brightness-95",
  bad: "border border-bad bg-bad-soft text-bad hover:brightness-95",
  quiet: "text-ink hover:bg-sunken",
};

type Look = { variant?: keyof typeof variants; small?: boolean };

const classes = ({ variant = "secondary", small }: Look, extra = "") =>
  `inline-flex items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap transition-colors disabled:opacity-60 ${
    small ? "min-h-9 px-3 text-sm" : "min-h-11 px-4"
  } ${variants[variant]} ${extra}`;

export function Button({ variant, small, className, type = "button", ...rest }: ComponentProps<"button"> & Look) {
  return <button type={type} className={classes({ variant, small }, className)} {...rest} />;
}

export function ButtonLink({ variant, small, className, ...rest }: ComponentProps<typeof Link> & Look) {
  return <Link className={classes({ variant, small }, className)} {...rest} />;
}
