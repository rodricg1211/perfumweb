import Link from "next/link";
import { Badge, Card, CardMedia } from "@/components/ui";
import { ProductImage } from "./ProductImage";
import { AddToCartButton } from "./AddToCartButton";
import { formatSoles } from "@/lib/format";
import { precioDesde, presentacionDesde } from "@/lib/catalog-format";
import type { ProductoCardDTO } from "@/lib/catalog-types";

/** Card oscura del carrusel "Los más vendidos" (inicio). */
export function FeaturedCard({ producto, posicion }: { producto: ProductoCardDTO; posicion: number }) {
  const href = `/catalogo/${producto.slug}`;
  const desde = precioDesde(producto.presentaciones);
  const pres = presentacionDesde(producto.presentaciones);

  return (
    <Card tone="dark" interactive className="flex h-full flex-col gap-gutter-md">
      <Link href={href} tabIndex={-1} aria-hidden>
        <CardMedia className="border-outline/30 bg-surface-dark">
          <ProductImage
            src={producto.imagen?.url}
            alt={producto.imagen?.alt ?? producto.nombre}
            sizes="(min-width: 1024px) 380px, (min-width: 640px) 45vw, 85vw"
            className="bg-surface-dark [&_span]:text-outline/40"
          />
          <Badge tone="gold" className="absolute left-3 top-3">
            #{posicion} Más vendido
          </Badge>
        </CardMedia>
      </Link>

      <div className="space-y-gutter-sm">
        <p className="font-sans text-label-sm uppercase text-on-surface-dark-muted">{producto.marca}</p>
        <h3 className="font-display text-title-lg">
          <Link href={href} className="hover:text-primary">
            {producto.nombre}
          </Link>
        </h3>
        {producto.acordes && <p className="text-body-md text-on-surface-dark-muted">{producto.acordes}</p>}
      </div>

      <div className="mt-auto flex items-end justify-between gap-gutter-md">
        <div>
          <p className="font-sans text-label-sm uppercase text-on-surface-dark-muted">Desde</p>
          <p data-price className="font-sans text-title-md text-primary">
            {desde != null ? formatSoles(desde) : "—"}
          </p>
        </div>
        <div className="flex gap-gutter-sm">
          <Link
            href={href}
            className="inline-flex h-8 items-center justify-center rounded-sm border border-outline px-3 font-sans text-label-sm uppercase text-on-surface-dark transition-colors duration-state-change hover:border-primary hover:text-primary"
          >
            Detalle
          </Link>
          <AddToCartButton size="sm" presentacionId={pres?.id} disponible={pres?.disponible ?? false} />
        </div>
      </div>
    </Card>
  );
}