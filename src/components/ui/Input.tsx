import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  /** Ícono a la izquierda (input-field-icon), p. ej. una lupa */
  icon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, icon, className, id, ...props },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

  return (
    <div className="flex flex-col gap-gutter-sm">
      {label && (
        <label htmlFor={inputId} className="font-sans text-label-sm uppercase text-on-surface-variant">
          {label}
        </label>
      )}

      <div className="relative">
        {icon && (
          <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-on-surface-variant">
            {icon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "h-11 w-full rounded-sm border bg-surface-container px-3 font-sans text-body-md text-on-surface",
            "placeholder:text-on-surface-variant/70",
            "transition-colors duration-state-change ease-state-change",
            "focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary",
            error ? "border-error" : "border-outline-subtle",
            icon && "pl-10",
            className,
          )}
          {...props}
        />
      </div>

      {error ? (
        <p id={`${inputId}-error`} role="alert" className="text-body-md text-error">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-body-md text-on-surface-variant">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
