import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant =
  | "primary" // dorado sólido: acción principal
  | "outline" // contorno oscuro, para fondos claros
  | "outline-dark" // contorno claro, para fondos oscuros
  | "icon"; // botón cuadrado con solo ícono

type Size = "sm" | "md";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  /** Ícono a la izquierda del texto (button-with-icon) */
  leftIcon?: ReactNode;
  loading?: boolean;
}

const base =
  "inline-flex items-center justify-center gap-2 rounded-sm font-sans uppercase " +
  "transition-colors duration-state-change ease-state-change " +
  "disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary:
    "bg-primary text-primary-foreground border border-primary hover:bg-primary-hover hover:border-primary-hover",
  outline:
    "bg-transparent text-on-surface border border-outline-subtle hover:border-primary hover:text-primary-foreground hover:bg-surface-container",
  "outline-dark":
    "bg-transparent text-on-surface-dark border border-outline hover:border-primary hover:text-primary",
  icon: "bg-transparent text-current border border-outline-subtle hover:border-primary p-0",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-label-sm",
  md: "h-11 px-6 text-label-lg",
};

const iconSizes: Record<Size, string> = {
  sm: "h-8 w-8",
  md: "h-10 w-10",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", leftIcon, loading, className, children, disabled, type = "button", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(base, variants[variant], variant === "icon" ? iconSizes[size] : sizes[size], className)}
      {...props}
    >
      {loading ? (
        <span
          aria-hidden
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : (
        leftIcon
      )}
      {children}
    </button>
  );
});
