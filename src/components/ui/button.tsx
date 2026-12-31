import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "orange" | "care" | "danger";
  size?: "sm" | "md" | "lg";
}

const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary: "bg-signal text-white hover:bg-signal-800 border border-transparent",
  secondary: "bg-navy text-white hover:bg-navy-900 border border-transparent",
  outline: "bg-white text-ink border border-steel hover:border-signal hover:text-signal",
  ghost: "bg-transparent text-ink hover:bg-cloud border border-transparent",
  orange: "bg-orange text-navy font-semibold hover:bg-orange-600 border border-transparent",
  care: "bg-care text-white hover:bg-care-700 border border-transparent",
  danger: "bg-danger text-white hover:opacity-90 border border-transparent",
};

const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-9 px-3.5 text-sm rounded-[var(--radius-sm)]",
  md: "h-11 px-5 text-sm font-medium rounded-[var(--radius-md)]",
  lg: "h-12 px-6 text-base font-medium rounded-[var(--radius-md)]",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  ),
);
Button.displayName = "Button";
