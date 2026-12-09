import type { HTMLAttributes } from "react";

type BadgeVariant = "default" | "safeDeal" | "depositFree" | "deposit" | "operator" | "neutral";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-amber-100 text-amber-900 border-amber-200",
  safeDeal: "bg-emerald-50 text-emerald-800 border-emerald-200",
  depositFree: "bg-teal-50 text-teal-800 border-teal-200",
  deposit: "bg-slate-100 text-slate-800 border-slate-200",
  operator: "bg-indigo-50 text-indigo-800 border-indigo-200",
  neutral: "bg-white text-slate-700 border-slate-200",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ variant = "default", className = "", children, ...rest }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${VARIANT_CLASSES[variant]} ${className}`}
      {...rest}
    >
      {children}
    </span>
  );
}
