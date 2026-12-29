import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Card, ButtonLink } from "@/components/ui";
import { IconChat } from "@/components/icons";
import { requerirStaff } from "@/server/auth/sesion";
import { getDetallePedido } from "@/server/pedidos/admin-detalle";
import { REGEX_CODIGO } from "@/server/pedidos/codigo";
import { ESTADOS, estadoVisible, type EstadoPedidoKey } from "@/lib/pedido-estados";
import { AccionesPedido } from "./AccionesPedido";
import { formatSoles } from "@/lib/format";
import { formatTelefono, whatsappUrl } from "@/lib/whatsapp";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: "Detalle del pedido" };

type Params = Promise<{ codigo: string }>;

export default function DetallePage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="text-body-md text-on-surface-variant">Cargando pedido…</p>}>
      <Detalle params={params} />
    </Suspense>
  );
}

const ENTREGA = {
  ENTREGA_LOCAL_CAJAMARCA: "Entrega local en Cajamarca",
  ENVIO_NACIONAL: "Envío nacional por agencia",
  RECOJO_CAJAMARCA: "Recojo en Cajamarca",
} as const;

const fecha = (iso: string) =>
  new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));

const nombreEstado = (e: string | null) => (e ? (ESTADOS[e as EstadoPedidoKey]?.texto ?? e) : "—");

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="font-sans text-label-sm uppercase text-on-surface-variant">{etiqueta}</p>
      <p className="text-body-md text-on-surface">{children}</p>
    </div>
  );
}

async function Detalle({ params }: { params: Params }) {
  await connection();
  await requerirStaff();
  const { codigo } = await params;
  if (!REGEX_CODIGO.test(codigo)) notFound();
  const p = await getDetallePedido(codigo);
  if (!p) notFound();

  const est = estadoVisible(p.estado, p.vencido);
  const wa = whatsappUrl(p.clienteTelefono, `Hola ${p.clienteNombre.split(" ")[0]}, te escribimos de MAISON NOIR por tu pedido ${p.codigo}.`);

  return (
    <div className="space-y-gutter-lg">
      <Link href="/admin/pedidos" className="font-sans text-label-sm uppercase underline hover:text-primary-foreground">
        ← Volver a pedidos
      </Link>

      <header className="flex flex-wrap items-center gap-gutter-md">
        <h1 data-testid="codigo" className="font-mono text-headline-md">
          {p.codigo}
        </h1>
        <span className={cn("rounded-sm border px-2 py-0.5 font-sans text-label-sm uppercase", est.clase)}>
          {p.vencido ? "Vencido" : est.texto}
        </span>
        <span className="text-body-md text-on-surface-variant">Creado el {fecha(p.creadoEn)}</span>
      </header>

      {p.estado === "PENDIENTE" && (
        <p className="text-body-md text-on-surface-variant">
          {p.vencido ? "El plazo de pago venció el " : "Plazo de pago hasta el "}
          <strong>{fecha(p.expiraEn)}</strong>.
        </p>
      )}
      {p.motivoCancelacion && <p className="text-body-md text-error">Motivo: {p.motivoCancelacion}</p>}

      <div className="grid gap-gutter-lg lg:grid-cols-[1fr_360px]">
        <div className="space-y-gutter-lg">
          <Card className="space-y-gutter-md">
            <h2 className="font-display text-title-lg">Productos</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-body-md">
                <thead className="border-b border-outline-subtle font-sans text-label-sm uppercase text-on-surface-variant">
                  <tr>
                    <th className="py-2">Producto</th>
                    <th className="py-2">Lote</th>
                    <th className="py-2 text-right">Cant.</th>
                    <th className="py-2 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {p.items.map((i) => (
                    <tr key={i.id} className="border-b border-outline-subtle last:border-0">
                      <td className="py-2">
                        {i.nombre} <span className="text-on-surface-variant">({i.presentacion})</span>
                      </td>
                      <td className="py-2 font-mono text-on-surface-variant">{i.lote ?? "—"}</td>
                      <td className="py-2 text-right">{i.cantidad}</td>
                      <td data-price className="py-2 text-right">
                        {formatSoles(i.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="space-y-1 border-t border-outline-subtle pt-gutter-md text-body-md">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Subtotal</span>
                <span data-price>{formatSoles(p.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Envío</span>
                <span data-price>{p.tipoEntrega === "ENVIO_NACIONAL" ? "Por cobrar en agencia" : formatSoles(p.costoEnvio)}</span>
              </div>
              <div className="flex justify-between font-sans text-title-md">
                <span>Total a cobrar por Yape</span>
                <span data-price>{formatSoles(p.total)}</span>
              </div>
            </div>
          </Card>

          <Card className="space-y-gutter-md">
            <h2 className="font-display text-title-lg">Historial</h2>
            <ol className="space-y-gutter-sm text-body-md">
              {p.eventos.map((e) => (
                <li key={e.id} className="flex flex-wrap gap-x-gutter-md border-l-2 border-primary pl-gutter-md">
                  <span className="text-on-surface-variant">{fecha(e.creadoEn)}</span>
                  <span>
                    {e.estadoAnterior ? `${nombreEstado(e.estadoAnterior)} → ` : ""}
                    <strong>{nombreEstado(e.estadoNuevo)}</strong>
                  </span>
                  <span className="text-on-surface-variant">
                    {e.usuario ?? "Sistema"}
                    {e.nota ? ` · ${e.nota}` : ""}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <aside className="space-y-gutter-lg">
            <AccionesPedido codigo={p.codigo} estado={p.estado} total={p.total} />
          <Card className="space-y-gutter-md">
            <h2 className="font-display text-title-lg">Cliente</h2>
            <Dato etiqueta="Nombre">{p.clienteNombre}</Dato>
            <Dato etiqueta="Celular">{formatTelefono(p.clienteTelefono)}</Dato>
            {p.clienteDni && <Dato etiqueta="DNI">{p.clienteDni}</Dato>}
            <ButtonLink href={wa} variant="outline" size="sm" leftIcon={<IconChat width={14} height={14} />}>
              Escribir por WhatsApp
            </ButtonLink>
          </Card>

          <Card className="space-y-gutter-md">
            <h2 className="font-display text-title-lg">Entrega</h2>
            <Dato etiqueta="Tipo">{ENTREGA[p.tipoEntrega]}</Dato>
            {p.tipoEntrega === "ENVIO_NACIONAL" && <Dato etiqueta="Agencia">{p.agencia ?? "—"}</Dato>}
            {(p.ciudad || p.departamento) && (
              <Dato etiqueta="Destino">{[p.ciudad, p.departamento].filter(Boolean).join(", ")}</Dato>
            )}
            {p.direccion && <Dato etiqueta={p.tipoEntrega === "ENVIO_NACIONAL" ? "Sucursal" : "Dirección"}>{p.direccion}</Dato>}
            {p.referencia && <Dato etiqueta="Referencia">{p.referencia}</Dato>}
            {p.notaCliente && <Dato etiqueta="Nota del cliente">{p.notaCliente}</Dato>}
          </Card>

          <Card className="space-y-gutter-md">
            <h2 className="font-display text-title-lg">Pago</h2>
            {p.pagos.map((g) => (
              <div key={g.id} className="space-y-gutter-sm">
                <Dato etiqueta="Método y estado">
                  {g.metodo} · {g.estado === "VERIFICADO" ? "Verificado" : g.estado === "RECHAZADO" ? "Rechazado" : "Pendiente"}
                </Dato>
                <Dato etiqueta="Monto">{formatSoles(g.monto)}</Dato>
                {g.numeroOperacion && <Dato etiqueta="N.º de operación">{g.numeroOperacion}</Dato>}
                {g.verificadoPor && g.verificadoEn && (
                  <Dato etiqueta="Verificado por">
                    {g.verificadoPor} · {fecha(g.verificadoEn)}
                  </Dato>
                )}
                {g.notas && <Dato etiqueta="Notas">{g.notas}</Dato>}
              </div>
            ))}
          </Card>
        </aside>
      </div>
    </div>
  );
}