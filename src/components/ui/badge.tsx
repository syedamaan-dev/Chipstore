import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: "neutral" | "signal" | "orange" | "care" | "danger" | "warning";
}

const tones: Record<NonNullable<BadgeProps["tone"]>, string> = {
  neutral: "bg-cloud text-slate border border-steel",
  signal: "bg-signal-50 text-signal border border-signal-100",
  orange: "bg-orange-50 text-navy border border-orange/40",
  care: "bg-care-50 text-care-700 border border-care/30",
  danger: "bg-danger-50 text-danger border border-danger/20",
  warning: "bg-warning-50 text-warning-700 border border-warning-700/20",
};

export function Badge({ className, tone = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-[var(--radius-xs)] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
