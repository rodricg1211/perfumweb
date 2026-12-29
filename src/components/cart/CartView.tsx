"use client";

import Link from "next/link";
import { Button, ButtonLink, Card } from "@/components/ui";
import { IconMinus, IconPlus } from "@/components/icons";
import { ProductImage } from "@/components/catalog/ProductImage";
import { formatSoles } from "@/lib/format";
import { MAX_CANTIDAD } from "@/lib/cart";
import { useCarrito } from "./CartProvider";
import { useCotizacion } from "./useCotizacion";

export function CartView() {
  const { items, cambiar, quitar } = useCarrito();
  const { cargando, datos, error } = useCotizacion(items);

  if (items.length === 0) {
    return (
      <div className="space-y-gutter-md py-section text-center">
        <p className="font-display text-headline-md text-on-surface">Tu carrito está vacío</p>
        <p className="text-body-md text-on-surface-variant">Explora la colección y añade tu próxima fragancia.</p>
        <ButtonLink href="/catalogo">Ver catálogo</ButtonLink>
      </div>
    );
  }

  if (cargando) {
    return <p className="py-section text-center text-body-md text-on-surface-variant">Actualizando precios y disponibilidad…</p>;
  }

  if (error || !datos) {
    return (
      <p role="alert" className="py-section text-center text-body-md text-error">
        No pudimos cargar tu carrito. Recarga la página e inténtalo de nuevo.
      </p>
    );
  }

  const hayProblemas = datos.lineas.some((l) => !l.disponible) || datos.faltantes.length > 0;

  return (
    <div className="grid gap-gutter-xl lg:grid-cols-[1fr_360px]">
      <div className="space-y-gutter-md">
        {datos.faltantes.length > 0 && (
          <div role="alert" className="rounded-md border border-error bg-surface-container p-gutter-md text-body-md text-error">
            Algunos productos ya no están disponibles.{" "}
            <button type="button" className="underline" onClick={() => datos.faltantes.forEach(quitar)}>
              Quitarlos del carrito
            </button>
          </div>
        )}

        {datos.lineas.map((l) => {
          const tope = Math.max(1, Math.min(MAX_CANTIDAD, l.maxUnidades));
          return (
            <Card key={l.presentacionId} className="flex gap-gutter-md" data-testid="cart-line">
              <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-sm border border-outline-subtle bg-surface">
                <ProductImage src={l.imagen?.url} alt={l.imagen?.alt ?? l.nombreProducto} sizes="80px" />
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-gutter-sm">
                <div className="flex items-start justify-between gap-gutter-md">
                  <div className="min-w-0">
                    <p className="font-sans text-label-sm uppercase text-on-surface-variant">{l.marca}</p>
                    <h2 className="font-display text-title-lg text-on-surface">
                      <Link href={`/catalogo/${l.slug}`} className="hover:text-primary-foreground hover:underline">
                        {l.nombreProducto}
                      </Link>
                    </h2>
                    <p className="text-body-md text-on-surface-variant">
                      {l.nombrePresentacion} · {formatSoles(l.precioUnitario)}
                    </p>
                  </div>
                  <p data-price className="font-sans text-title-md text-on-surface">
                    {formatSoles(l.subtotal)}
                  </p>
                </div>

                {!l.disponible && (
                  <p role="alert" className="text-body-md text-error">
                    {l.maxUnidades > 0 ? `Solo quedan ${l.maxUnidades}. Ajusta la cantidad.` : "Agotado por ahora."}
                  </p>
                )}

                <div className="mt-auto flex items-center justify-between">
                  <div role="group" aria-label="Cantidad" className="flex h-9 items-center rounded-sm border border-outline-subtle">
                    <button
                      type="button"
                      aria-label="Disminuir cantidad"
                      disabled={l.cantidad <= 1}
                      onClick={() => cambiar(l.presentacionId, l.cantidad - 1)}
                      className="flex h-full w-9 items-center justify-center disabled:opacity-40"
                    >
                      <IconMinus width={14} height={14} />
                    </button>
                    <span className="w-8 text-center text-body-md tabular-nums">{l.cantidad}</span>
                    <button
                      type="button"
                      aria-label="Aumentar cantidad"
                      disabled={l.cantidad >= tope}
                      onClick={() => cambiar(l.presentacionId, l.cantidad + 1)}
                      className="flex h-full w-9 items-center justify-center disabled:opacity-40"
                    >
                      <IconPlus width={14} height={14} />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => quitar(l.presentacionId)}
                    className="font-sans text-label-sm uppercase text-on-surface-variant underline hover:text-error"
                  >
                    Quitar
                  </button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <aside>
        <Card className="space-y-gutter-md lg:sticky lg:top-24">
          <h2 className="font-display text-title-lg">Resumen</h2>
          <div className="flex justify-between text-body-md">
            <span className="text-on-surface-variant">Subtotal</span>
            <span data-price>{formatSoles(datos.subtotal)}</span>
          </div>
          <p className="text-body-md text-on-surface-variant">
            El envío se calcula en el siguiente paso. Pagas por Yape y confirmas con tu captura por WhatsApp.
          </p>
          {hayProblemas ? (
            <Button disabled className="w-full">
              Revisa tu carrito
            </Button>
          ) : (
            <ButtonLink href="/checkout" className="w-full">
              Continuar con el pedido
            </ButtonLink>
          )}
          <ButtonLink href="/catalogo" variant="outline" size="sm" className="w-full">
            Seguir explorando
          </ButtonLink>
        </Card>
      </aside>
    </div>
  );
}