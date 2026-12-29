import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { TiendaShell } from "@/components/layout/TiendaShell";
import { Badge, ChipLink, Input } from "@/components/ui";
import { IconSearch } from "@/components/icons";
import { ProductCard } from "@/components/catalog/ProductCard";
import { getCatalogo, getFamilias } from "@/server/catalog";
import {
  GENEROS,
  GENERO_A_URL,
  MOMENTOS,
  MOMENTO_A_URL,
  hrefCatalogo,
  parseFiltros,
} from "@/lib/catalog-filters";
import { GENERO_LABEL, MOMENTO_LABEL } from "@/lib/catalog-types";

export const metadata: Metadata = {
  title: "Catálogo de fragancias",
  description:
    "Perfumes de nicho, diseñador y árabes originales. Frascos sellados y decants de 5 y 10 ml, con envíos a todo el Perú.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function CatalogoPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <TiendaShell activa="catalogo">
      <div className="bg-surface">
        <div className="container space-y-gutter-xl py-section">
          {/* Los filtros viven en la URL (searchParams): se leen en la parte dinámica */}
          <Suspense fallback={<CatalogoSkeleton />}>
            <CatalogoContenido searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </TiendaShell>
  );
}

async function CatalogoContenido({ searchParams }: { searchParams: SearchParams }) {
  const filtros = parseFiltros(await searchParams);
  const [productos, familias] = await Promise.all([getCatalogo(filtros), getFamilias()]);
  const hayFiltros = Boolean(filtros.genero || filtros.familia || filtros.momento || filtros.q);

  return (
    <>
      <header className="flex flex-col justify-between gap-gutter-lg border-b border-outline-subtle pb-gutter-lg md:flex-row md:items-end">
        <div className="space-y-gutter-md">
          <Badge>Curaduría olfativa</Badge>
          <h1 className="font-display text-headline-lg-mobile text-on-surface md:text-headline-lg">
            Colección de Fragancias
          </h1>
          <p className="max-w-lg text-body-md text-on-surface-variant">
            Filtra por perfil olfativo, género u ocasión. Cambia al instante entre frasco sellado y formato decant.
          </p>
        </div>

        {/* Búsqueda: formulario GET normal (funciona sin JavaScript) */}
        <form action="/catalogo" method="get" role="search" className="w-full md:w-72">
          {filtros.genero && <input type="hidden" name="genero" value={GENERO_A_URL[filtros.genero]} />}
          {filtros.familia && <input type="hidden" name="familia" value={filtros.familia} />}
          {filtros.momento && <input type="hidden" name="momento" value={MOMENTO_A_URL[filtros.momento]} />}
          <Input
            name="q"
            type="search"
            label="Buscador rápido"
            placeholder="Oud, Vainilla, Xerjoff..."
            defaultValue={filtros.q}
            maxLength={60}
            icon={<IconSearch width={16} height={16} />}
          />
        </form>
      </header>

      <section
        id="familias"
        aria-label="Filtros"
        className="scroll-mt-20 grid gap-gutter-lg rounded-md border border-outline-subtle bg-surface-container p-gutter-lg md:grid-cols-3"
      >
        <GrupoFiltro titulo="Género">
          <ChipLink href={hrefCatalogo({ ...filtros, genero: undefined })} selected={!filtros.genero}>
            Todos
          </ChipLink>
          {GENEROS.map((g) => (
            <ChipLink key={g} href={hrefCatalogo({ ...filtros, genero: g })} selected={filtros.genero === g}>
              {GENERO_LABEL[g]}
            </ChipLink>
          ))}
        </GrupoFiltro>

        <GrupoFiltro titulo="Familia olfativa">
          <ChipLink href={hrefCatalogo({ ...filtros, familia: undefined })} selected={!filtros.familia}>
            Todas
          </ChipLink>
          {familias.map((f) => (
            <ChipLink key={f.slug} href={hrefCatalogo({ ...filtros, familia: f.slug })} selected={filtros.familia === f.slug}>
              {f.nombre}
            </ChipLink>
          ))}
        </GrupoFiltro>

        <GrupoFiltro titulo="Momento de uso">
          <ChipLink href={hrefCatalogo({ ...filtros, momento: undefined })} selected={!filtros.momento}>
            Todos
          </ChipLink>
          {MOMENTOS.map((m) => (
            <ChipLink key={m} href={hrefCatalogo({ ...filtros, momento: m })} selected={filtros.momento === m}>
              {MOMENTO_LABEL[m]}
            </ChipLink>
          ))}
        </GrupoFiltro>
      </section>

      <p aria-live="polite" className="font-sans text-label-sm uppercase text-on-surface-variant">
        {productos.length === 1 ? "1 fragancia" : `${productos.length} fragancias`}
        {filtros.q && ` para “${filtros.q}”`}
        {hayFiltros && (
          <>
            {" · "}
            <Link href="/catalogo" className="text-on-surface underline underline-offset-4 hover:text-primary-foreground">
              Limpiar filtros
            </Link>
          </>
        )}
      </p>

      {productos.length === 0 ? (
        <div className="rounded-md border border-dashed border-outline-subtle p-gutter-xl text-center">
          <p className="font-display text-title-lg text-on-surface">No encontramos fragancias con esos filtros</p>
          <p className="mt-2 text-body-md text-on-surface-variant">
            Prueba con otra familia olfativa o escríbenos por WhatsApp y la conseguimos para ti.
          </p>
        </div>
      ) : (
        <ul className="grid gap-gutter-lg sm:grid-cols-2 lg:grid-cols-3">
          {productos.map((p, i) => (
            <li key={p.id} className="h-full">
              <ProductCard producto={p} priority={i < 3} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function GrupoFiltro({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="space-y-gutter-sm">
      <p className="font-sans text-label-sm uppercase text-on-surface-variant">{titulo}</p>
      <div className="flex flex-wrap gap-gutter-sm">{children}</div>
    </div>
  );
}

function CatalogoSkeleton() {
  return (
    <div aria-busy="true" className="space-y-gutter-xl">
      <div className="h-32 animate-pulse rounded-md bg-outline-subtle/40" />
      <div className="h-32 animate-pulse rounded-md bg-outline-subtle/40" />
      <div className="grid gap-gutter-lg sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-96 animate-pulse rounded-md bg-outline-subtle/40" />
        ))}
      </div>
    </div>
  );
}
