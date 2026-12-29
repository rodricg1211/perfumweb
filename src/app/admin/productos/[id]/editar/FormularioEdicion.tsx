"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Input } from "@/components/ui";
import { actualizarProductoAction } from "@/app/actions/productos";
import { CATEGORIA_LABEL, GENERO_LABEL, MOMENTO_LABEL } from "@/lib/catalog-types";
import { cn } from "@/lib/cn";
import type { ProductoEdicion } from "@/server/producto-edicion";

const claseCampo = (error?: string) =>
  cn(
    "rounded-sm border bg-surface-container px-3 text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary",
    error ? "border-error" : "border-outline-subtle",
  );

function Selector({ name, label, defaultValue, error, children }: { name: string; label: string; defaultValue: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-gutter-sm">
      <label htmlFor={name} className="font-sans text-label-sm uppercase text-on-surface-variant">
        {label}
      </label>
      <select id={name} name={name} defaultValue={defaultValue} aria-invalid={error ? true : undefined} className={cn("h-11", claseCampo(error))}>
        {children}
      </select>
      {error && <p role="alert" className="text-body-md text-error">{error}</p>}
    </div>
  );
}

type FilaFrasco = { id: number; ml: number; precio: string; activa: boolean };

export function FormularioEdicion({ producto, marcas }: { producto: ProductoEdicion; marcas: { id: number; nombre: string }[] }) {
  const router = useRouter();
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);
  const [pendiente, startTransition] = useTransition();
  const [frascos, setFrascos] = useState<FilaFrasco[]>(
    producto.frascos.map((f) => ({ id: f.id, ml: f.ml, precio: String(f.precio), activa: f.activa })),
  );
  const [decant, setDecant] = useState((producto.decant10?.activa ?? false) || (producto.decant5?.activa ?? false));
  const [destacado, setDestacado] = useState(producto.destacado);

  function cambiarFrasco(id: number, cambios: Partial<FilaFrasco>) {
    setFrascos((l) => l.map((f) => (f.id === id ? { ...f, ...cambios } : f)));
  }

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const t = (k: string) => String(fd.get(k) ?? "");
    const entrada = {
      productoId: producto.id,
      nombre: t("nombre"),
      marcaId: t("marcaId"),
      marcaNueva: t("marcaNueva"),
      genero: t("genero"),
      categoria: t("categoria"),
      etiqueta: t("etiqueta"),
      acordes: t("acordes"),
      descripcion: t("descripcion"),
      momentos: fd.getAll("momentos").map(String),
      destacado,
      frascos: frascos.map((f) => ({ presentacionId: f.id, precio: f.precio, activa: f.activa })),
      vendeDecant: decant,
      decant10Precio: decant ? t("decant10Precio") : "",
      decant5Precio: decant ? t("decant5Precio") : "",
    };
    setErrores({});
    setMensaje(null);
    setExito(null);
    startTransition(async () => {
      try {
        const r = await actualizarProductoAction(entrada);
        if (r.ok) {
          setExito(r.mensaje ?? "Cambios guardados.");
          router.refresh();
        } else {
          setErrores(r.errores);
          setMensaje(r.mensaje);
        }
      } catch {
        setMensaje("Hubo un problema de conexión. Inténtalo de nuevo.");
      }
    });
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-gutter-lg">
      <Card className="space-y-gutter-md">
        <h2 className="font-display text-title-lg">Datos del perfume</h2>
        <Input name="nombre" label="Nombre" defaultValue={producto.nombre} autoComplete="off" error={errores.nombre} />

        <div className="grid gap-gutter-md sm:grid-cols-2">
          <Selector name="marcaId" label="Marca" defaultValue={String(producto.marcaId)} error={errores.marca ?? errores.marcaId}>
            <option value="">— Otra marca (escríbela) —</option>
            {marcas.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre}
              </option>
            ))}
          </Selector>
          <Input name="marcaNueva" label="Marca nueva" hint="Solo si no está en la lista" autoComplete="off" error={errores.marcaNueva} />
        </div>

        <div className="grid gap-gutter-md sm:grid-cols-2">
          <Selector name="genero" label="Género" defaultValue={producto.genero} error={errores.genero}>
            {Object.entries(GENERO_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Selector>
          <Selector name="categoria" label="Categoría" defaultValue={producto.categoria} error={errores.categoria}>
            {Object.entries(CATEGORIA_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Selector>
        </div>

        <div className="grid gap-gutter-md sm:grid-cols-2">
          <Input name="etiqueta" label="Etiqueta (opcional)" defaultValue={producto.etiqueta} autoComplete="off" error={errores.etiqueta} />
          <Input name="acordes" label="Acordes (opcional)" defaultValue={producto.acordes} autoComplete="off" error={errores.acordes} />
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <label htmlFor="descripcion" className="font-sans text-label-sm uppercase text-on-surface-variant">
            Descripción (opcional)
          </label>
          <textarea id="descripcion" name="descripcion" rows={4} defaultValue={producto.descripcion} className={cn("py-2", claseCampo(errores.descripcion))} />
          {errores.descripcion && <p role="alert" className="text-body-md text-error">{errores.descripcion}</p>}
        </div>

        <fieldset className="space-y-gutter-sm">
          <legend className="font-sans text-label-sm uppercase text-on-surface-variant">Momento de uso (opcional)</legend>
          <div className="flex flex-wrap gap-gutter-lg">
            {Object.entries(MOMENTO_LABEL).map(([k, v]) => (
              <label key={k} className="flex items-center gap-2 text-body-md">
                <input type="checkbox" name="momentos" value={k} defaultChecked={producto.momentos.includes(k as never)} className="h-4 w-4 accent-primary" />
                {v}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="flex items-center gap-2 text-body-md">
          <input type="checkbox" checked={destacado} onChange={(e) => setDestacado(e.target.checked)} className="h-4 w-4 accent-primary" />
          Destacado (aparece en &quot;Los más vendidos&quot; del inicio)
        </label>
      </Card>

      <Card className="space-y-gutter-md">
        <h2 className="font-display text-title-lg">Precios y presentaciones</h2>
        <p className="text-body-md text-on-surface-variant">
          Para un tamaño nuevo de frasco usa <strong>+ Lote</strong> (más abajo). Aquí cambias precios o dejas de vender un tamaño.
        </p>

        {frascos.length === 0 && <p className="text-body-md text-on-surface-variant">Este perfume no tiene frascos sellados.</p>}
        {frascos.map((f, i) => (
          <div key={f.id} className="grid items-end gap-gutter-md sm:grid-cols-[8rem_1fr_auto]">
            <p className="pb-3 font-display text-title-lg">{f.ml} ML</p>
            <Input label="Precio S/" inputMode="decimal" autoComplete="off" value={f.precio} onChange={(e) => cambiarFrasco(f.id, { precio: e.target.value })} error={errores[`frascos.${i}.precio`]} />
            <label className="flex items-center gap-2 pb-3 text-body-md">
              <input type="checkbox" checked={f.activa} onChange={(e) => cambiarFrasco(f.id, { activa: e.target.checked })} className="h-4 w-4 accent-primary" />
              Se vende
            </label>
          </div>
        ))}

        <fieldset className="space-y-gutter-md border-t border-outline-subtle pt-gutter-md">
          <legend className="font-sans text-label-sm uppercase text-on-surface-variant">¿Se vende en decant?</legend>
          <div className="flex gap-gutter-lg">
            <label className="flex items-center gap-2 text-body-md">
              <input type="radio" name="vendeDecant" checked={decant} onChange={() => setDecant(true)} className="h-4 w-4 accent-primary" />
              Sí
            </label>
            <label className="flex items-center gap-2 text-body-md">
              <input type="radio" name="vendeDecant" checked={!decant} onChange={() => setDecant(false)} className="h-4 w-4 accent-primary" />
              No
            </label>
          </div>
          {decant && (
            <div className="grid gap-gutter-md sm:grid-cols-2">
              <Input name="decant10Precio" label="Decant 10 ml: precio S/" inputMode="decimal" autoComplete="off" defaultValue={producto.decant10 ? String(producto.decant10.precio) : ""} error={errores.decant10Precio} />
              <Input name="decant5Precio" label="Decant 5 ml: precio S/" inputMode="decimal" autoComplete="off" defaultValue={producto.decant5 ? String(producto.decant5.precio) : ""} error={errores.decant5Precio} />
            </div>
          )}
          {errores.decant && <p role="alert" className="text-body-md text-error">{errores.decant}</p>}
        </fieldset>
        {errores.presentaciones && <p role="alert" className="text-body-md text-error">{errores.presentaciones}</p>}
      </Card>

      {mensaje && (
        <p role="alert" data-testid="edicion-error" className="rounded-sm border border-error p-gutter-sm text-body-md text-error">
          {mensaje}
        </p>
      )}
      {exito && (
        <p role="status" data-testid="edicion-exito" className="rounded-sm border border-primary p-gutter-sm text-body-md text-on-surface">
          {exito}
        </p>
      )}
      <Button type="submit" loading={pendiente}>
        Guardar cambios
      </Button>
    </form>
  );
}