import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** light: plano crema (catálogo, checkout) · dark: plano carbón (hero, garantías) */
  tone?: "light" | "dark";
  /** Borde dorado al pasar el cursor (cards clicables del catálogo) */
  interactive?: boolean;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { tone = "light", interactive = false, className, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        "rounded-md border p-gutter-md",
        tone === "light" && "border-outline-subtle bg-surface-container text-on-surface",
        tone === "dark" && "border-outline/40 bg-surface-dark-elevated text-on-surface-dark",
        interactive &&
          "transition-colors duration-state-change ease-state-change hover:border-primary focus-within:border-primary",
        className,
      )}
      {...props}
    />
  );
});

/** Marco de imagen: relación 4:5 y esquinas lg, como en el catálogo. */
export function CardMedia({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("relative aspect-[4/5] overflow-hidden rounded-lg border border-outline-subtle bg-surface", className)}
      {...props}
    />
  );
}
