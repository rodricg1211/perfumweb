"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, ButtonLink, Card, Input } from "@/components/ui";
import { useCarrito } from "@/components/cart/CartProvider";
import { useCotizacion } from "@/components/cart/useCotizacion";
import { crearPedidoAction } from "@/app/actions/pedido";
import { AGENCIAS } from "@/lib/agencias";
import { formatSoles } from "@/lib/format";
import { cn } from "@/lib/cn";

type Entrega = "ENTREGA_LOCAL_CAJAMARCA" | "ENVIO_NACIONAL";

const campoTexto = (fd: FormData, k: string) => String(fd.get(k) ?? "");

export function CheckoutForm({ costoEnvioLocal }: { costoEnvioLocal: number }) {
  const router = useRouter();
  const { items, vaciar } = useCarrito();
  const { cargando, datos } = useCotizacion(items);
  const [entrega, setEntrega] = useState<Entrega>("ENTREGA_LOCAL_CAJAMARCA");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [pendiente, startTransition] = useTransition();

  if (items.length === 0) {
    return (
      <div className="space-y-gutter-md py-section text-center">
        <p className="font-display text-headline-md">Tu carrito está vacío</p>
        <ButtonLink href="/catalogo">Ver catálogo</ButtonLink>
      </div>
    );
  }
  if (cargando || !datos) {
    return <p className="py-section text-center text-body-md text-on-surface-variant">Cargando tu pedido…</p>;
  }

  const hayProblemas = datos.lineas.some((l) => !l.disponible) || datos.faltantes.length > 0;
  const envio = entrega === "ENTREGA_LOCAL_CAJAMARCA" ? costoEnvioLocal : 0;
  const total = Math.round((datos.subtotal + envio) * 100) / 100;

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (hayProblemas) return;
    const fd = new FormData(e.currentTarget);

    const base = {
      nombre: campoTexto(fd, "nombre"),
      telefono: campoTexto(fd, "telefono"),
      nota: campoTexto(fd, "nota"),
      sitio_web: campoTexto(fd, "sitio_web"),
      items,
      tipoEntrega: entrega,
    };
    const entrada =
      entrega === "ENTREGA_LOCAL_CAJAMARCA"
        ? { ...base, direccion: campoTexto(fd, "direccion"), referencia: campoTexto(fd, "referencia") }
        : {
            ...base,
            dni: campoTexto(fd, "dni"),
            departamento: campoTexto(fd, "departamento"),
            ciudad: campoTexto(fd, "ciudad"),
            agencia: campoTexto(fd, "agencia"),
            direccion: campoTexto(fd, "direccion"),
          };

    setErrores({});
    setMensaje(null);
    startTransition(async () => {
      try {
        const r = await crearPedidoAction(entrada);
        if (r.ok) {
          vaciar();
          router.push(`/pedido/${r.codigo}`);
        } else {
          setErrores(r.errores);
          setMensaje(r.mensaje ?? "No pudimos registrar tu pedido.");
        }
      } catch {
        setMensaje("Hubo un problema de conexión. Inténtalo de nuevo.");
      }
    });
  }

  return (
    <form onSubmit={enviar} noValidate className="grid gap-gutter-xl lg:grid-cols-[1fr_380px]">
      <div className="space-y-gutter-xl">
        {/* Campo trampa para bots: oculto a personas */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            Sitio web
            <input type="text" name="sitio_web" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        <section className="space-y-gutter-md">
          <h2 className="font-display text-title-lg">1. Tus datos</h2>
          <Input name="nombre" label="Nombre completo" autoComplete="name" error={errores.nombre} />
          <Input
            name="telefono"
            label="Celular (WhatsApp)"
            inputMode="tel"
            autoComplete="tel"
            placeholder="948 215 630"
            error={errores.telefono}
          />
        </section>

        <section className="space-y-gutter-md">
          <h2 className="font-display text-title-lg">2. Cómo recibirlo</h2>
          <div role="radiogroup" aria-label="Tipo de entrega" className="grid gap-gutter-sm sm:grid-cols-2">
            {(
              [
                ["ENTREGA_LOCAL_CAJAMARCA", "Entrega local en Cajamarca", "Te lo llevamos a tu dirección"],
                ["ENVIO_NACIONAL", "Envío nacional por agencia", "Olva, Shalom u otra · flete por cobrar"],
              ] as const
            ).map(([valor, titulo, detalle]) => (
              <button
                key={valor}
                type="button"
                role="radio"
                aria-checked={entrega === valor}
                onClick={() => {
                  setEntrega(valor);
                  setErrores({});
                }}
                className={cn(
                  "rounded-md border p-gutter-md text-left transition-colors duration-state-change",
                  entrega === valor ? "border-primary bg-surface-container" : "border-outline-subtle hover:border-primary",
                )}
              >
                <span className="block font-sans text-label-lg uppercase">{titulo}</span>
                <span className="block text-body-md text-on-surface-variant">{detalle}</span>
              </button>
            ))}
          </div>
          {errores.tipoEntrega && <p role="alert" className="text-body-md text-error">{errores.tipoEntrega}</p>}

          {entrega === "ENTREGA_LOCAL_CAJAMARCA" ? (
            <div className="space-y-gutter-md">
              <Input name="direccion" label="Dirección en Cajamarca" autoComplete="street-address" error={errores.direccion} />
              <Input name="referencia" label="Referencia (opcional)" hint="Ej. frente al parque, casa verde" error={errores.referencia} />
            </div>
          ) : (
            <div className="space-y-gutter-md">
              <Input name="dni" label="DNI de quien recoge" inputMode="numeric" maxLength={8} hint="La agencia lo pide para entregar el paquete" error={errores.dni} />
              <div className="grid gap-gutter-md sm:grid-cols-2">
                <Input name="departamento" label="Departamento" error={errores.departamento} />
                <Input name="ciudad" label="Ciudad o provincia" error={errores.ciudad} />
              </div>
              <div className="flex flex-col gap-gutter-sm">
                <label htmlFor="agencia" className="font-sans text-label-sm uppercase text-on-surface-variant">
                  Agencia
                </label>
                <select
                  id="agencia"
                  name="agencia"
                  defaultValue=""
                  aria-invalid={errores.agencia ? true : undefined}
                  className={cn(
                    "h-11 rounded-sm border bg-surface-container px-3 text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary",
                    errores.agencia ? "border-error" : "border-outline-subtle",
                  )}
                >
                  <option value="" disabled>
                    Elige una agencia
                  </option>
                  {AGENCIAS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
                {errores.agencia && <p role="alert" className="text-body-md text-error">{errores.agencia}</p>}
              </div>
              <Input name="direccion" label="Sucursal o dirección de la agencia (opcional)" error={errores.direccion} />
            </div>
          )}
          <Input name="nota" label="Nota para nosotros (opcional)" error={errores.nota} />
        </section>
      </div>

      <aside>
        <Card className="space-y-gutter-md lg:sticky lg:top-24">
          <h2 className="font-display text-title-lg">Tu pedido</h2>
          <ul className="space-y-gutter-sm text-body-md">
            {datos.lineas.map((l) => (
              <li key={l.presentacionId} className="flex justify-between gap-gutter-md">
                <span>
                  {l.cantidad} × {l.nombreProducto} <span className="text-on-surface-variant">({l.nombrePresentacion})</span>
                  {!l.disponible && <span className="block text-error">Sin stock suficiente</span>}
                </span>
                <span data-price>{formatSoles(l.subtotal)}</span>
              </li>
            ))}
          </ul>
          <div className="space-y-1 border-t border-outline-subtle pt-gutter-md text-body-md">
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Subtotal</span>
              <span data-price>{formatSoles(datos.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Envío</span>
              <span data-price>
                {entrega === "ENVIO_NACIONAL" ? "Por cobrar" : envio > 0 ? formatSoles(envio) : "Gratis"}
              </span>
            </div>
            <div className="flex justify-between pt-gutter-sm font-sans text-title-md">
              <span>Total a pagar ahora</span>
              <span data-price>{formatSoles(total)}</span>
            </div>
          </div>
          <p className="text-body-md text-on-surface-variant">
            Tras confirmar verás el código de tu pedido y el número de Yape. Tienes un plazo limitado para enviar tu captura por WhatsApp.
          </p>
          {mensaje && (
            <p role="alert" data-testid="checkout-error" className="rounded-sm border border-error p-gutter-sm text-body-md text-error">
              {mensaje}
            </p>
          )}
          <Button type="submit" className="w-full" loading={pendiente} disabled={hayProblemas}>
            Confirmar pedido
          </Button>
          <Link href="/carrito" className="block text-center font-sans text-label-sm uppercase text-on-surface-variant underline">
            Volver al carrito
          </Link>
        </Card>
      </aside>
    </form>
  );
}
