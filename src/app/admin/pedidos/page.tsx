import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Card } from "@/components/ui";
import { requerirStaff } from "@/server/auth/sesion";
import { listarPedidos } from "@/server/pedidos/admin-lista";
import { TABS, hrefPedidos, parseFiltrosPedidos } from "@/lib/pedidos-filtros";
import { formatSoles } from "@/lib/format";
import { formatTelefono } from "@/lib/whatsapp";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Pedidos" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function PedidosPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<p className="text-body-md text-on-surface-variant">Cargando pedidos…</p>}>
      <Lista searchParams={searchParams} />
    </Suspense>
  );
}

const ESTADOS: Record<string, { texto: string; clase: string }> = {
  PENDIENTE: { texto: "Esperando pago", clase: "border-outline-subtle text-on-surface-variant" },
  PAGO_ENVIADO: { texto: "Por verificar", clase: "border-primary bg-primary/15 text-on-surface" },
  CONFIRMADO: { texto: "Confirmado", clase: "border-negro-carbon bg-negro-carbon text-crema-calido" },
  PREPARANDO: { texto: "Preparando", clase: "border-negro-carbon text-on-surface" },
  ENTREGADO: { texto: "Entregado", clase: "border-outline-subtle bg-surface text-on-surface" },
  EXPIRADO: { texto: "Vencido", clase: "border-error text-error" },
  CANCELADO: { texto: "Cancelado", clase: "border-error text-error" },
};

const ENTREGA = { ENTREGA_LOCAL_CAJAMARCA: "Local", ENVIO_NACIONAL: "Nacional", RECOJO_CAJAMARCA: "Recojo" } as const;

const fecha = (iso: string) =>
  new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", dateStyle: "short", timeStyle: "short" }).format(new Date(iso));

async function Lista({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  await requerirStaff();
  const f = parseFiltrosPedidos(await searchParams);
  const { filas, total, paginas } = await listarPedidos(f);
  const pagina = Math.min(f.pagina, paginas);

  return (
    <div className="space-y-gutter-lg">
      <header className="flex flex-col justify-between gap-gutter-md md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-headline-lg-mobile text-on-surface md:text-headline-lg">Pedidos</h1>
          <p className="text-body-md text-on-surface-variant" data-testid="total-pedidos">
            {total} {total === 1 ? "pedido" : "pedidos"}
          </p>
        </div>

        {/* Búsqueda: formulario GET normal; conserva la pestaña activa */}
        <form action="/admin/pedidos" className="flex gap-gutter-sm">
          {f.tab !== "todos" && <input type="hidden" name="estado" value={f.tab} />}
          <input
            name="q"
            defaultValue={f.q}
            placeholder="Código, nombre o celular"
            aria-label="Buscar pedido"
            className="h-10 w-64 rounded-sm border border-outline-subtle bg-surface-container px-3 text-body-md focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <button type="submit" className="h-10 rounded-sm bg-primary px-4 font-sans text-label-sm uppercase text-primary-foreground hover:bg-primary-hover">
            Buscar
          </button>
        </form>
      </header>

      <nav aria-label="Estado" className="flex flex-wrap gap-gutter-sm">
        {TABS.map((t) => (
          <Link
            key={t.clave}
            href={hrefPedidos(f, { tab: t.clave, pagina: 1 })}
            aria-current={t.clave === f.tab ? "page" : undefined}
            className={cn(
              "rounded-sm border px-3 py-1.5 font-sans text-label-sm uppercase transition-colors",
              t.clave === f.tab
                ? "border-negro-carbon bg-negro-carbon text-crema-calido"
                : "border-outline-subtle hover:border-primary",
            )}
          >
            {t.texto}
          </Link>
        ))}
      </nav>

      {filas.length === 0 ? (
        <Card className="py-section text-center text-body-md text-on-surface-variant">No hay pedidos con estos filtros.</Card>
      ) : (
        <div className="overflow-x-auto rounded-md border border-outline-subtle bg-surface-container">
          <table className="w-full min-w-[760px] text-left text-body-md">
            <thead className="border-b border-outline-subtle font-sans text-label-sm uppercase text-on-surface-variant">
              <tr>
                <th className="px-4 py-3">Código</th>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Entrega</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Creado</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((p) => {
                const est = p.vencido ? ESTADOS.EXPIRADO : (ESTADOS[p.estado] ?? ESTADOS.PENDIENTE);
                return (
                  <tr key={p.codigo} data-testid="fila-pedido" className="border-b border-outline-subtle last:border-0 hover:bg-surface">
                    <td className="px-4 py-3 font-mono">
                      <Link href={`/admin/pedidos/${p.codigo}`} className="underline hover:text-primary-foreground">
                        {p.codigo}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      {p.clienteNombre}
                      <span className="block text-on-surface-variant">{formatTelefono(p.clienteTelefono)}</span>
                    </td>
                    <td className="px-4 py-3">{ENTREGA[p.tipoEntrega]}</td>
                    <td data-price className="px-4 py-3 text-right">
                      {formatSoles(p.total)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-block rounded-sm border px-2 py-0.5 font-sans text-label-sm uppercase", est.clase)}>
                        {p.vencido ? "Vencido" : est.texto}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-on-surface-variant">{fecha(p.creadoEn)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {paginas > 1 && (
        <nav aria-label="Paginación" className="flex items-center justify-between text-body-md">
          {pagina > 1 ? (
            <Link href={hrefPedidos(f, { pagina: pagina - 1 })} className="underline">
              ← Anterior
            </Link>
          ) : (
            <span />
          )}
          <span className="text-on-surface-variant">
            Página {pagina} de {paginas}
          </span>
          {pagina < paginas ? (
            <Link href={hrefPedidos(f, { pagina: pagina + 1 })} className="underline">
              Siguiente →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}