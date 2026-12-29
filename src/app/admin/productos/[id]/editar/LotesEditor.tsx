"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Input } from "@/components/ui";
import { agregarLoteAction, ajustarLoteAction, eliminarLoteAction } from "@/app/actions/lotes";
import { formatSoles } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { LoteEdicion } from "@/server/producto-edicion";

const fecha = (iso: string) =>
  new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", dateStyle: "short" }).format(new Date(iso));

const NUEVO = "nuevo";

interface Props {
  producto: { id: number; nombre: string };
  tamanos: { ml: number; precio: number }[];
  lotes: LoteEdicion[];
}

export function LotesEditor({ producto, tamanos, lotes }: Props) {
  const [aviso, setAviso] = useState<string | null>(null);
  return (
    <div className="space-y-gutter-lg" id="lotes">
      {aviso && (
        <p role="status" data-testid="lotes-aviso" className="rounded-sm border border-primary p-gutter-sm text-body-md text-on-surface">
          {aviso}
        </p>
      )}
      <Card className="space-y-gutter-md">
        <h2 className="font-display text-title-lg">Lotes</h2>
        {lotes.length === 0 ? (
          <p className="text-body-md text-on-surface-variant">Este perfume no tiene lotes. Agrega el primero abajo.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-body-md">
              <thead className="border-b border-outline-subtle font-sans text-label-sm uppercase text-on-surface-variant">
                <tr>
                  <th className="py-2">Lote</th>
                  <th className="py-2">Ingreso</th>
                  <th className="py-2 text-right">ml/frasco</th>
                  <th className="py-2 text-right">Stock</th>
                  <th className="py-2 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {lotes.map((l) => (
                  <FilaLote key={l.id} lote={l} alTerminar={setAviso} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <FormularioLote productoId={producto.id} tamanos={tamanos} alTerminar={setAviso} />
    </div>
  );
}

function FilaLote({ lote, alTerminar }: { lote: LoteEdicion; alTerminar: (m: string) => void }) {
  const router = useRouter();
  const [modo, setModo] = useState<"ver" | "ajustar" | "eliminar">("ver");
  const [unidades, setUnidades] = useState(String(lote.unidadesSelladas));
  const [motivo, setMotivo] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [pendiente, startTransition] = useTransition();

  function cerrar() {
    setModo("ver");
    setErrores({});
    setMensaje(null);
  }

  function ajustar() {
    setErrores({});
    setMensaje(null);
    startTransition(async () => {
      try {
        const r = await ajustarLoteAction({ loteId: lote.id, unidades, motivo });
        if (r.ok) {
          alTerminar(r.mensaje ?? "Lote ajustado.");
          setMotivo("");
          setModo("ver");
          router.refresh();
        } else {
          setErrores(r.errores);
          setMensaje(r.mensaje);
        }
      } catch {
        setMensaje("Error de conexión. Inténtalo de nuevo.");
      }
    });
  }

  function eliminar() {
    setMensaje(null);
    startTransition(async () => {
      try {
        const r = await eliminarLoteAction(lote.id);
        if (r.ok) {
          alTerminar(r.mensaje ?? "Lote eliminado.");
          router.refresh();
        } else {
          setMensaje(r.mensaje);
        }
      } catch {
        setMensaje("Error de conexión. Inténtalo de nuevo.");
      }
    });
  }

  return (
    <>
      <tr className="border-b border-outline-subtle last:border-0" data-testid="fila-lote">
        <td className="py-2 font-mono">{lote.codigo}</td>
        <td className="py-2 text-on-surface-variant">{fecha(lote.fechaIngreso)}</td>
        <td className="py-2 text-right">{lote.mlPorFrasco} ml</td>
        <td className="py-2 text-right">
          {lote.unidadesSelladas}
          {lote.unidadesReservadas > 0 && <span className="text-on-surface-variant"> ({lote.unidadesReservadas} reservados)</span>}
          {lote.mlAbierto > 0 && <span className="text-on-surface-variant"> · {lote.mlAbierto} ml abiertos</span>}
        </td>
        <td className="py-2 text-right">
          {modo === "ver" && (
            <span className="inline-flex gap-gutter-sm">
              <Button size="sm" variant="outline" onClick={() => setModo("ajustar")}>
                Ajustar
              </Button>
              <Button size="sm" variant="outline" onClick={() => setModo("eliminar")}>
                Eliminar
              </Button>
            </span>
          )}
        </td>
      </tr>
      {modo === "ajustar" && (
        <tr className="border-b border-outline-subtle bg-surface-container">
          <td colSpan={5} className="space-y-gutter-sm p-gutter-md">
            <div className="grid gap-gutter-md sm:grid-cols-[10rem_1fr]">
              <Input label="Unidades correctas" inputMode="numeric" autoComplete="off" value={unidades} onChange={(e) => setUnidades(e.target.value)} error={errores.unidades} />
              <Input label="Motivo" placeholder="Conteo mal hecho, frasco roto…" autoComplete="off" value={motivo} onChange={(e) => setMotivo(e.target.value)} error={errores.motivo} />
            </div>
            {mensaje && <p role="alert" className="text-body-md text-error">{mensaje}</p>}
            <div className="flex gap-gutter-sm">
              <Button size="sm" loading={pendiente} onClick={ajustar}>
                Guardar ajuste
              </Button>
              <Button size="sm" variant="outline" onClick={cerrar}>
                Cancelar
              </Button>
            </div>
          </td>
        </tr>
      )}
      {modo === "eliminar" && (
        <tr className="border-b border-outline-subtle bg-surface-container">
          <td colSpan={5} className="space-y-gutter-sm p-gutter-md">
            <p className="text-body-md">
              ¿Eliminar el lote <strong className="font-mono">{lote.codigo}</strong> con {lote.unidadesSelladas} unidades? Si ya tuvo pedidos se desactiva y se conserva el historial.
            </p>
            {mensaje && <p role="alert" className="text-body-md text-error">{mensaje}</p>}
            <div className="flex gap-gutter-sm">
              <Button size="sm" loading={pendiente} onClick={eliminar}>
                Sí, eliminar
              </Button>
              <Button size="sm" variant="outline" onClick={cerrar}>
                Cancelar
              </Button>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function FormularioLote({
  productoId,
  tamanos,
  alTerminar,
}: {
  productoId: number;
  tamanos: { ml: number; precio: number }[];
  alTerminar: (m: string) => void;
}) {
  const router = useRouter();
  const [version, setVersion] = useState(0); // al guardar, el formulario se vuelve a montar en blanco
  const [tamano, setTamano] = useState<string>(tamanos[0] ? String(tamanos[0].ml) : NUEVO);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [pendiente, startTransition] = useTransition();
  const esNuevo = tamano === NUEVO;

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const t = (k: string) => String(fd.get(k) ?? "");
    const entrada = {
      productoId,
      mlPorFrasco: esNuevo ? t("mlNuevo") : tamano,
      cantidad: t("cantidad"),
      codigo: t("codigo"),
      precio: esNuevo ? t("precio") : "",
      costoPorFrasco: t("costo"),
    };
    setErrores({});
    setMensaje(null);
    startTransition(async () => {
      try {
        const r = await agregarLoteAction(entrada);
        if (r.ok) {
          alTerminar(r.mensaje ?? "Lote agregado.");
          setVersion((v) => v + 1);
          router.refresh();
        } else {
          setErrores(r.errores);
          setMensaje(r.mensaje);
        }
      } catch {
        setMensaje("Error de conexión. Inténtalo de nuevo.");
      }
    });
  }

  return (
    <Card className="space-y-gutter-md" id="nuevo-lote">
      <h2 className="font-display text-title-lg">+ Lote</h2>
      <form key={version} onSubmit={enviar} noValidate className="grid gap-gutter-md sm:grid-cols-2">
        <div className="flex flex-col gap-gutter-sm">
          <label htmlFor="tamano" className="font-sans text-label-sm uppercase text-on-surface-variant">
            Tamaño del frasco
          </label>
          <select
            id="tamano"
            value={tamano}
            onChange={(e) => setTamano(e.target.value)}
            className={cn(
              "h-11 rounded-sm border bg-surface-container px-3 text-body-md focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary",
              errores.mlPorFrasco ? "border-error" : "border-outline-subtle",
            )}
          >
            {tamanos.map((x) => (
              <option key={x.ml} value={x.ml}>
                {x.ml} ml · {formatSoles(x.precio)}
              </option>
            ))}
            <option value={NUEVO}>Otro tamaño (nuevo)…</option>
          </select>
          {errores.mlPorFrasco && !esNuevo && <p role="alert" className="text-body-md text-error">{errores.mlPorFrasco}</p>}
        </div>
        <Input name="cantidad" label="Frascos que ingresan" inputMode="numeric" autoComplete="off" error={errores.cantidad} />

        {esNuevo && (
          <>
            <Input name="mlNuevo" label="ml del tamaño nuevo" inputMode="numeric" placeholder="200" autoComplete="off" error={errores.mlPorFrasco} />
            <Input name="precio" label="Precio de este tamaño S/" inputMode="decimal" autoComplete="off" hint="Se crea la presentación y sale en la tienda" error={errores.precio} />
          </>
        )}

        <Input name="codigo" label="Código del lote (opcional)" placeholder="Se genera solo" autoComplete="off" error={errores.codigo} />
        <Input name="costo" label="Costo por frasco S/ (opcional)" inputMode="decimal" autoComplete="off" error={errores.costoPorFrasco} />

        {mensaje && (
          <p role="alert" data-testid="lote-error" className="rounded-sm border border-error p-gutter-sm text-body-md text-error sm:col-span-2">
            {mensaje}
          </p>
        )}
        <div className="sm:col-span-2">
          <Button type="submit" loading={pendiente}>
            Agregar lote
          </Button>
        </div>
      </form>
    </Card>
  );
}