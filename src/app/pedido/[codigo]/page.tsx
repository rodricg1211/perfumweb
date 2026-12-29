import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { TiendaShell } from "@/components/layout/TiendaShell";
import { ButtonLink, Card } from "@/components/ui";
import { IconChat } from "@/components/icons";
import { getPedidoPorCodigo } from "@/server/pedidos/consulta";
import { REGEX_CODIGO } from "@/server/pedidos/codigo";
import { formatSoles } from "@/lib/format";
import { formatTelefono, whatsappUrl } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Pedido registrado",
  robots: { index: false, follow: false },
};

type Params = Promise<{ codigo: string }>;

export default function PedidoPage({ params }: { params: Params }) {
  return (
    <TiendaShell>
      <div className="bg-surface">
        <div className="container py-section">
          <Suspense fallback={<p className="text-body-md text-on-surface-variant">Cargando tu pedido…</p>}>
            <Contenido params={params} />
          </Suspense>
        </div>
      </div>
    </TiendaShell>
  );
}

const ENTREGA = {
  ENTREGA_LOCAL_CAJAMARCA: "Entrega local en Cajamarca",
  ENVIO_NACIONAL: "Envío nacional por agencia",
  RECOJO_CAJAMARCA: "Recojo en Cajamarca",
} as const;

const hora = (iso: string) =>
  new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));

async function Contenido({ params }: { params: Params }) {
  await connection();
  const { codigo } = await params;
  if (!REGEX_CODIGO.test(codigo)) notFound();
  const p = await getPedidoPorCodigo(codigo);
  if (!p) notFound();

  const expirado = p.estado === "EXPIRADO" || p.vencido;
  const pendiente = p.estado === "PENDIENTE" && !p.vencido;

  const mensaje = `Hola MAISON NOIR, te envío el comprobante de mi pedido ${p.codigo} por ${formatSoles(p.total)}.`;
  const wa = p.pago.whatsapp ? whatsappUrl(p.pago.whatsapp, mensaje) : null;

  return (
    <div className="mx-auto max-w-2xl space-y-gutter-xl">
      <header className="space-y-gutter-sm text-center">
        <p className="font-sans text-label-sm uppercase text-primary-foreground">
          {expirado ? "Pedido vencido" : pendiente ? "Pedido registrado" : `Estado: ${p.estado}`}
        </p>
        <h1 className="font-display text-headline-lg-mobile md:text-headline-lg">Gracias, {p.clienteNombre.split(" ")[0]}</h1>
        <p className="text-body-md text-on-surface-variant">Tu código de pedido</p>
        <p data-testid="codigo" className="font-mono text-headline-md tracking-widest">
          {p.codigo}
        </p>
      </header>

      {expirado ? (
        <Card className="space-y-gutter-sm border-error text-center">
          <p className="text-body-md text-error">
            El plazo de pago de este pedido venció y el stock fue liberado. Puedes hacer un pedido nuevo o escribirnos.
          </p>
          <ButtonLink href="/catalogo">Volver al catálogo</ButtonLink>
        </Card>
      ) : pendiente ? (
        <Card className="space-y-gutter-md">
          <h2 className="font-display text-title-lg">Cómo pagar</h2>
          <ol className="list-decimal space-y-gutter-sm pl-5 text-body-md">
            <li>
              Yapea <strong data-price>{formatSoles(p.total)}</strong> al número{" "}
              <strong>{p.pago.yapeNumero ? formatTelefono(p.pago.yapeNumero) : "—"}</strong>
              {p.pago.yapeTitular && <> a nombre de {p.pago.yapeTitular}</>}.
            </li>
            <li>
              Envía la captura por WhatsApp indicando el código <strong>{p.codigo}</strong>.
            </li>
            <li>Verificamos el pago y coordinamos tu entrega.</li>
          </ol>
          <p className="text-body-md text-on-surface-variant">
            Pagar antes de: <strong>{hora(p.expiraEn)}</strong>. Pasado ese plazo el pedido se anula.
          </p>
          {wa && (
            <ButtonLink href={wa} leftIcon={<IconChat width={16} height={16} />} className="w-full">
              Enviar captura por WhatsApp
            </ButtonLink>
          )}
        </Card>
      ) : null}

      <Card className="space-y-gutter-md">
        <h2 className="font-display text-title-lg">Resumen</h2>
        <ul className="space-y-gutter-sm text-body-md">
          {p.items.map((i, k) => (
            <li key={k} className="flex justify-between gap-gutter-md">
              <span>
                {i.cantidad} × {i.nombre} <span className="text-on-surface-variant">({i.presentacion})</span>
              </span>
              <span data-price>{formatSoles(i.subtotal)}</span>
            </li>
          ))}
        </ul>
        <div className="space-y-1 border-t border-outline-subtle pt-gutter-md text-body-md">
          <div className="flex justify-between">
            <span className="text-on-surface-variant">Subtotal</span>
            <span data-price>{formatSoles(p.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-on-surface-variant">Envío</span>
            <span data-price>
              {p.tipoEntrega === "ENVIO_NACIONAL" ? "Por cobrar en agencia" : p.costoEnvio > 0 ? formatSoles(p.costoEnvio) : "Gratis"}
            </span>
          </div>
          <div className="flex justify-between font-sans text-title-md">
            <span>Total</span>
            <span data-price>{formatSoles(p.total)}</span>
          </div>
        </div>
        <div className="border-t border-outline-subtle pt-gutter-md text-body-md text-on-surface-variant">
          <p>{ENTREGA[p.tipoEntrega]}</p>
          {p.tipoEntrega === "ENVIO_NACIONAL" ? (
            <p>
              {p.agencia} · {p.ciudad}, {p.departamento}
            </p>
          ) : (
            <p>{p.direccion}</p>
          )}
          <p>Contacto: {p.telefonoEnmascarado}</p>
        </div>
      </Card>
    </div>
  );
}
