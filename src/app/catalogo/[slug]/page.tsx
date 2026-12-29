import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TiendaShell } from "@/components/layout/TiendaShell";
import { Badge } from "@/components/ui";
import { ProductGallery } from "@/components/catalog/ProductGallery";
import { ProductPurchase } from "@/components/catalog/ProductPurchase";
import { Piramide, Rendimiento } from "@/components/catalog/PerfilOlfativo";
import { getProductoBySlug, getTienda } from "@/server/catalog";
import { FAMILIA_SIN_CLASIFICAR } from "@/lib/familia";
import { textoInsignia, textoMarcaGenero } from "@/lib/catalog-format";
import { whatsappUrl } from "@/lib/whatsapp";
import type { ProductoDetalleDTO } from "@/lib/catalog-types";

type Params = Promise<{ slug: string }>;

// Los parámetros de la URL se conocen solo al pedir la página:
// la estructura (cabecera, pie) sale al instante y el producto entra por <Suspense>.
export default function ProductoPage({ params }: { params: Params }) {
  return (
    <TiendaShell activa="catalogo">
      <Suspense fallback={<ProductoSkeleton />}>
        <ProductoContenido params={params} />
      </Suspense>
    </TiendaShell>
  );
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductoBySlug(slug);
  if (!p) return { title: "Fragancia no encontrada" };

  return {
    title: p.nombre,
    description: p.descripcion ?? `${p.nombre} de ${p.marca}. ${p.acordes ?? ""}`.trim(),
  };
}

async function ProductoContenido({ params }: { params: Params }) {
  const { slug } = await params;
  const [producto, tienda] = await Promise.all([getProductoBySlug(slug), getTienda()]);
  if (!producto) notFound();

  const whatsappHref = tienda.whatsapp
    ? whatsappUrl(tienda.whatsapp, `Hola, quisiera consultar por ${producto.nombre} (${producto.marca}).`)
    : null;

  return (
    <div className="bg-surface">
      <JsonLd producto={producto} />

      <div className="container space-y-gutter-xl py-gutter-xl md:py-section">
        <nav aria-label="Migas de pan" className="font-sans text-label-sm uppercase text-on-surface-variant">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/catalogo" className="hover:text-primary-foreground">
                Catálogo
              </Link>
            </li>
            {producto.familia.slug !== FAMILIA_SIN_CLASIFICAR.slug && (
              <>
                <li aria-hidden>/</li>
                <li>
                  <Link href={`/catalogo?familia=${producto.familia.slug}`} className="hover:text-primary-foreground">
                    {producto.familia.nombre}
                  </Link>
                </li>
              </>
            )}
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-on-surface">
              {producto.nombre}
            </li>
          </ol>
        </nav>

        <div className="grid gap-gutter-xl lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
          <ProductGallery imagenes={producto.imagenes} nombre={producto.nombre} />

          <div className="space-y-gutter-lg">
            <div className="flex flex-wrap items-center gap-gutter-md">
              <Badge>{textoInsignia(producto)}</Badge>
              {producto.loteCodigo && (
                <span className="font-mono text-mono-md text-on-surface-variant">Lote #{producto.loteCodigo}</span>
              )}
            </div>

            <div className="space-y-gutter-sm">
              <p className="font-sans text-label-sm uppercase text-on-surface-variant">{textoMarcaGenero(producto)}</p>
              <h1 className="font-display text-headline-lg-mobile text-on-surface md:text-headline-lg">
                {producto.nombre}
              </h1>
              {producto.descripcion && (
                <p className="text-body-lg text-on-surface-variant">{producto.descripcion}</p>
              )}
            </div>

            <ProductPurchase presentaciones={producto.presentaciones} whatsappHref={whatsappHref} />
          </div>
        </div>

        {(producto.notas.length > 0 || producto.rendimiento) && (
          <div className="grid gap-gutter-lg border-t border-outline-subtle pt-gutter-xl lg:grid-cols-[1.6fr_1fr]">
            <Piramide notas={producto.notas} />
            {producto.rendimiento && <Rendimiento rendimiento={producto.rendimiento} />}
          </div>
        )}
      </div>
    </div>
  );
}

/** Datos estructurados para que Google muestre precio y marca. */
function JsonLd({ producto }: { producto: ProductoDetalleDTO }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: producto.nombre,
    brand: { "@type": "Brand", name: producto.marca },
    description: producto.descripcion ?? undefined,
    image: producto.imagenes.map((i) => i.url),
    offers: producto.presentaciones.map((p) => ({
      "@type": "Offer",
      name: p.nombre,
      price: p.precio.toFixed(2),
      priceCurrency: "PEN",
      availability: p.disponible ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    })),
  };

  return (
    <script
      type="application/ld+json"
      // "<" escapado para que ningún texto pueda cerrar la etiqueta <script>
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

function ProductoSkeleton() {
  return (
    <div aria-busy="true" className="bg-surface">
      <div className="container grid gap-gutter-xl py-section lg:grid-cols-2">
        <div className="aspect-[4/5] animate-pulse rounded-lg bg-outline-subtle/40" />
        <div className="space-y-gutter-lg">
          <div className="h-6 w-40 animate-pulse rounded-sm bg-outline-subtle/40" />
          <div className="h-12 w-3/4 animate-pulse rounded-sm bg-outline-subtle/40" />
          <div className="h-24 animate-pulse rounded-sm bg-outline-subtle/40" />
        </div>
      </div>
    </div>
  );
}