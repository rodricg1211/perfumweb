"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Input } from "@/components/ui";
import {
  cancelarPedidoAction,
  entregarPedidoAction,
  prepararPedidoAction,
  verificarPagoAction,
} from "@/app/actions/pedido-admin";
import { accionesPermitidas } from "@/lib/pedido-estados";
import { formatSoles } from "@/lib/format";

export function AccionesPedido({ codigo, estado, total }: { codigo: string; estado: string; total: number }) {
  const router = useRouter();
  const [pendiente, startTransition] = useTransition();
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [cancelando, setCancelando] = useState(false);
  const acciones = accionesPermitidas(estado);

  if (acciones.length === 0) return null;

  function ejecutar(fn: () => Promise<{ ok: true } | { ok: false; mensaje: string }>) {
    setMensaje(null);
    startTransition(async () => {
      try {
        const r = await fn();
        if (r.ok) router.refresh();
        else setMensaje(r.mensaje);
      } catch {
        setMensaje("Hubo un problema de conexión. Inténtalo de nuevo.");
      }
    });
  }

  return (
    <Card className="space-y-gutter-md border-primary">
      <h2 className="font-display text-title-lg">Acciones</h2>

      {acciones.includes("VERIFICAR_PAGO") && (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const numeroOperacion = String(new FormData(e.currentTarget).get("numeroOperacion") ?? "");
            ejecutar(() => verificarPagoAction(codigo, { numeroOperacion }));
          }}
          className="space-y-gutter-sm"
        >
          <Input
            name="numeroOperacion"
            label="N.º de operación de Yape"
            hint={`Cópialo de la captura. Comprueba que el monto sea ${formatSoles(total)}.`}
            autoComplete="off"
          />
          <Button type="submit" loading={pendiente} className="w-full">
            Verificar pago
          </Button>
        </form>
      )}

      {acciones.includes("PREPARAR") && (
        <Button className="w-full" loading={pendiente} onClick={() => ejecutar(() => prepararPedidoAction(codigo))}>
          Marcar como preparando
        </Button>
      )}

      {acciones.includes("ENTREGAR") && (
        <Button
          className="w-full"
          loading={pendiente}
          onClick={() => {
            if (window.confirm("¿Confirmas que el pedido fue entregado? El stock se descontará definitivamente.")) {
              ejecutar(() => entregarPedidoAction(codigo));
            }
          }}
        >
          Marcar como entregado
        </Button>
      )}

      {acciones.includes("CANCELAR") &&
        (cancelando ? (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              const motivo = String(new FormData(e.currentTarget).get("motivo") ?? "");
              ejecutar(() => cancelarPedidoAction(codigo, { motivo }));
            }}
            className="space-y-gutter-sm border-t border-outline-subtle pt-gutter-md"
          >
            <Input name="motivo" label="Motivo de la cancelación" autoComplete="off" autoFocus />
            <div className="flex gap-gutter-sm">
              <Button type="submit" variant="outline" loading={pendiente} className="flex-1">
                Confirmar cancelación
              </Button>
              <Button type="button" variant="outline" onClick={() => setCancelando(false)} className="flex-1">
                Volver
              </Button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setCancelando(true)}
            className="block w-full text-center font-sans text-label-sm uppercase text-error underline"
          >
            Cancelar pedido
          </button>
        ))}

      {mensaje && (
        <p role="alert" data-testid="accion-error" className="rounded-sm border border-error p-gutter-sm text-body-md text-error">
          {mensaje}
        </p>
      )}
    </Card>
  );
}