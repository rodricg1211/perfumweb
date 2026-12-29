"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge, Card, CardMedia, Chip } from "@/components/ui";
import { ProductImage } from "./ProductImage";
import { cn } from "@/lib/cn";
import { formatSoles } from "@/lib/format";
import {
  etiquetaPresentacion,
  presentacionInicial,
  textoInsignia,
  textoMarcaGenero,
} from "@/lib/catalog-format";
import type { ProductoCardDTO } from "@/lib/catalog-types";


function textoStock(n: number): string {
  if (n <= 0) return "Agotado por ahora";
  if (n <= 3) return n === 1 ? "¡Última unidad!" : `¡Quedan ${n} unidades!`;
  return `${n} unidades disponibles`;
}
/** Card del catálogo (fondo claro). El cliente cambia de presentación y ve el precio al instante. */
export function ProductCard({ producto, priority = false }: { producto: ProductoCardDTO; priority?: boolean }) {
  const [selId, setSelId] = useState(presentacionInicial(producto.presentaciones)?.id);
  const sel = producto.presentaciones.find((p) => p.id === selId) ?? producto.presentaciones[0];
  const href = `/catalogo/${producto.slug}`;

  return (
    <Card interactive className="flex flex-col gap-gutter-md p-gutter-md">
      <Link href={href} tabIndex={-1} aria-hidden>
        <CardMedia>
          <ProductImage
            src={producto.imagen?.url}
            alt={producto.imagen?.alt ?? producto.nombre}
            sizes="(min-width: 1024px) 380px, (min-width: 640px) 45vw, 90vw"
            priority={priority}
          />
          <Badge className="absolute left-3 top-3">{textoInsignia(producto)}</Badge>
        </CardMedia>
      </Link>

      <div className="space-y-gutter-sm">
        <p className="font-sans text-label-sm uppercase text-on-surface-variant">{textoMarcaGenero(producto)}</p>
        <h3 className="font-display text-title-lg text-on-surface">
          <Link href={href} className="hover:text-primary-foreground hover:underline">
            {producto.nombre}
          </Link>
        </h3>
        {producto.acordes && <p className="text-body-md text-on-surface-variant">{producto.acordes}</p>}
                {sel && (
          <p
            data-testid="stock"
            className={cn("text-body-md", sel.disponible ? "text-on-surface-variant" : "text-error")}
          >
            {textoStock(sel.stock)}
          </p>
        )}
      </div>

      <div role="radiogroup" aria-label={`Presentación de ${producto.nombre}`} className="flex flex-wrap gap-gutter-sm">
        {producto.presentaciones.map((p) => (
          <Chip
            key={p.id}
            role="radio"
            aria-checked={p.id === sel?.id}
            selected={p.id === sel?.id}
            disabled={!p.disponible}
            onClick={() => setSelId(p.id)}
            className={cn(!p.disponible && "line-through")}
          >
            {p.nombre}
          </Chip>
        ))}
      </div>

      <div className="mt-auto flex items-end justify-between gap-gutter-md border-t border-outline-subtle pt-gutter-md">
        <div>
          <p className="font-sans text-label-sm uppercase text-on-surface-variant">
            {sel ? etiquetaPresentacion(sel) : "—"}
          </p>
          <p data-price className="font-sans text-title-md text-on-surface">
            {sel ? (sel.disponible ? formatSoles(sel.precio) : "Agotado") : "—"}
          </p>
        </div>
                <Link
          href={href}
          className="inline-flex h-8 items-center justify-center rounded-sm border border-outline-subtle px-3 font-sans text-label-sm uppercase text-on-surface transition-colors duration-state-change hover:border-primary"
        >
          Ver detalle
        </Link>
      </div>
    </Card>
  );
}
