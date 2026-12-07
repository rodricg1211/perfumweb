import { forwardRef, type ButtonHTMLAttributes, type HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/**
 * Chip de filtro / selector de presentación (chip-action).
 * Es un <button> con aria-pressed, así funciona con teclado y lector de pantalla.
 */
export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

export const Chip = forwardRef<HTMLButtonElement, ChipProps>(function Chip(
  { selected = false, className, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-pressed={selected}
      className={cn(
        "inline-flex h-7 items-center rounded-sm border px-3 font-sans text-label-sm uppercase",
        "transition-colors duration-state-change ease-state-change",
        selected
          ? "border-negro-carbon bg-negro-carbon text-crema-calido"
          : "border-outline-subtle bg-transparent text-on-surface hover:border-primary",
        "disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
});

/**
 * Badge informativo (no clicable): "NICHO · BEST SELLER", "#1 MÁS VENDIDO".
 * gold: sobre fondos oscuros · dark: sobre fotos claras.
 */
export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: "dark" | "gold";
}

export function Badge({ tone = "dark", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-sm px-2 py-0.5 font-sans text-label-sm uppercase",
        tone === "dark" && "bg-negro-carbon text-primary",
        tone === "gold" && "bg-primary text-primary-foreground",
        className,
      )}
      {...props}
    />
  );
}
