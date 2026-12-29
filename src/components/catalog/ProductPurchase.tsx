"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/ui";
import { AddToCartButton } from "./AddToCartButton";
import { IconBag, IconChat, IconMinus, IconPlus } from "@/components/icons";
import { cn } from "@/lib/cn";
import { MAX_CANTIDAD } from "@/lib/cart";
import { formatSoles } from "@/lib/format";
import { presentacionInicial } from "@/lib/catalog-format";
import type { PresentacionDTO } from "@/lib/catalog-types";



/**
 * Selector de presentación + cantidad + botón de compra (detalle del producto).
 * `whatsappHref` ya viene armado desde el servidor.
 */
export function ProductPurchase({
  presentaciones,
  whatsappHref,
}: {
  presentaciones: PresentacionDTO[];
  whatsappHref: string | null;
}) {
  const [selId, setSelId] = useState(presentacionInicial(presentaciones)?.id);
  const [cantidad, setCantidad] = useState(1);
  const sel = presentaciones.find((p) => p.id === selId) ?? presentaciones[0];

  if (!sel) {
    return <p className="text-body-md text-on-surface-variant">Esta fragancia aún no tiene presentaciones disponibles.</p>;
  }

  return (
    <div className="space-y-gutter-lg">
      <div className="flex items-end justify-between gap-gutter-md border-t border-outline-subtle pt-gutter-lg">
        <p className="font-sans text-label-sm uppercase text-on-surface-variant">Selecciona presentación</p>
        <p data-price className="font-display text-headline-md text-on-surface" aria-live="polite">
          {formatSoles(sel.precio)}
        </p>
      </div>

      <div role="radiogroup" aria-label="Presentación" className="flex flex-wrap gap-gutter-md">
        {presentaciones.map((p) => {
          const activa = p.id === sel.id;
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={activa}
              disabled={!p.disponible}
              onClick={() => setSelId(p.id)}
              className={cn(
                "flex min-w-24 flex-col items-start rounded-sm border px-4 py-2 text-left transition-colors duration-state-change ease-state-change",
                activa
                  ? "border-negro-carbon bg-negro-carbon text-crema-calido"
                  : "border-outline-subtle bg-surface-container text-on-surface hover:border-primary",
                "disabled:cursor-not-allowed disabled:opacity-50",
              )}
            >
              <span className={cn("font-sans text-label-sm uppercase", !p.disponible && "line-through")}>{p.nombre}</span>
              <span data-price className={cn("text-body-md", activa ? "text-on-surface-dark-muted" : "text-on-surface-variant")}>
                {p.disponible ? formatSoles(p.precio) : "Agotado"}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-gutter-md">
        <div
          role="group"
          aria-label="Cantidad"
          className="flex h-11 items-center rounded-sm border border-outline-subtle bg-surface-container"
        >
          <button
            type="button"
            aria-label="Disminuir cantidad"
            disabled={cantidad <= 1}
            onClick={() => setCantidad((c) => Math.max(1, c - 1))}
            className="flex h-full w-10 items-center justify-center text-on-surface hover:text-primary-foreground disabled:opacity-40"
          >
            <IconMinus width={16} height={16} />
          </button>
          <span aria-live="polite" className="w-8 text-center text-body-md tabular-nums">
            {cantidad}
          </span>
          <button
            type="button"
            aria-label="Aumentar cantidad"
            disabled={cantidad >= MAX_CANTIDAD}
            onClick={() => setCantidad((c) => Math.min(MAX_CANTIDAD, c + 1))}
            className="flex h-full w-10 items-center justify-center text-on-surface hover:text-primary-foreground disabled:opacity-40"
          >
            <IconPlus width={16} height={16} />
          </button>
        </div>

        <AddToCartButton
          className="flex-1 sm:flex-none sm:px-10"
          leftIcon={<IconBag width={16} height={16} />}
          presentacionId={sel.id}
          cantidad={cantidad}
          disponible={sel.disponible}
        >
          Añadir al carrito
        </AddToCartButton>
      </div>

      {whatsappHref && (
        <ButtonLink href={whatsappHref} variant="outline" size="sm" leftIcon={<IconChat width={14} height={14} />}>
          Consultar por WhatsApp
        </ButtonLink>
      )}
    </div>
  );
}
