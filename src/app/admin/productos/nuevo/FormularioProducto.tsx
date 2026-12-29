"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Input } from "@/components/ui";
import { crearProductoAction } from "@/app/actions/productos";
import { CATEGORIA_LABEL, GENERO_LABEL, MOMENTO_LABEL } from "@/lib/catalog-types";
import { cn } from "@/lib/cn";

type Opcion = { id: number; nombre: string };

const claseCampo = (error?: string) =>
  cn(
    "rounded-sm border bg-surface-container px-3 text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary",
    error ? "border-error" : "border-outline-subtle",
  );

function Selector({
  name,
  label,
  error,
  children,
}: {
  name: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-gutter-sm">
      <label htmlFor={name} className="font-sans text-label-sm uppercase text-on-surface-variant">
        {label}
      </label>
      <select id={name} name={name} defaultValue="" aria-invalid={error ? true : undefined} className={cn("h-11", claseCampo(error))}>
        {children}
      </select>
      {error && <p role="alert" className="text-body-md text-error">{error}</p>}
    </div>
  );
}

type FilaExtra = { id: number; ml: string; precio: string; unidades: string };

/**
 * Al crear un perfume se cambia la `key` del formulario interno: React lo vuelve a montar
 * y todos los campos y estados quedan en blanco (Next 16 conserva la página anterior en memoria).
 */
export function FormularioProducto({ marcas }: { marcas: Opcion[] }) {
  const [version, setVersion] = useState(0);
  return <Formulario key={version} marcas={marcas} alCrear={() => setVersion((v) => v + 1)} />;
}

function Formulario({ marcas, alCrear }: { marcas: Opcion[]; alCrear: () => void }) {
  const router = useRouter();
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [pendiente, startTransition] = useTransition();
  const [decant, setDecant] = useState(false); // ¿este perfume se vende en decant?
  const [masFrascos, setMasFrascos] = useState(false); // ¿tiene presentaciones de mayor ml?
  const [extras, setExtras] = useState<FilaExtra[]>([]);
  const [siguienteId, setSiguienteId] = useState(1);

  function elegirMasFrascos(si: boolean) {
    setMasFrascos(si);
    if (si && extras.length === 0) agregarFila();
  }
  function agregarFila() {
    setExtras((l) => [...l, { id: siguienteId, ml: "", precio: "", unidades: "" }]);
    setSiguienteId((n) => n + 1);
  }
  function cambiarFila(id: number, campo: "ml" | "precio" | "unidades", valor: string) {
    setExtras((l) => l.map((f) => (f.id === id ? { ...f, [campo]: valor } : f)));
  }

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const t = (k: string) => String(fd.get(k) ?? "");
    const entrada = {
      nombre: t("nombre"),
      marcaId: t("marcaId"),
      marcaNueva: t("marcaNueva"),
      genero: t("genero"),
      categoria: t("categoria"),
      etiqueta: t("etiqueta"),
      acordes: t("acordes"),
      descripcion: t("descripcion"),
      momentos: fd.getAll("momentos").map(String),
      frascoMl: t("frascoMl"),
      frascoPrecio: t("frascoPrecio"),
      frascoUnidades: t("frascoUnidades"),
      extras: masFrascos ? extras.map((f) => ({ ml: f.ml, precio: f.precio, unidades: f.unidades })) : [],
      decant10Precio: decant ? t("decant10Precio") : "",
      decant5Precio: decant ? t("decant5Precio") : "",
    };
    if (decant && !t("decant10Precio").trim() && !t("decant5Precio").trim()) {
      setErrores({ decant: "Indica el precio de al menos un decant (10 ml o 5 ml)" });
      setMensaje("Revisa los datos marcados en rojo.");
      return;
    }
    if (masFrascos && extras.length === 0) {
      setErrores({ masFrascos: "Agrega al menos un tamaño o elige No" });
      setMensaje("Revisa los datos marcados en rojo.");
      return;
    }
    setErrores({});
    setMensaje(null);
    startTransition(async () => {
      try {
        const r = await crearProductoAction(entrada);
        if (r.ok) {
          alCrear(); // limpia el formulario para el siguiente perfume
          router.push("/admin/productos");
          router.refresh();
        } else {
          setErrores(r.errores);
          setMensaje(r.mensaje ?? "No se pudo crear el perfume.");
        }
      } catch {
        setMensaje("Hubo un problema de conexión. Inténtalo de nuevo.");
      }
    });
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-gutter-lg">
      <Card className="space-y-gutter-md">
        <h2 className="font-display text-title-lg">1. Datos del perfume</h2>
        <Input name="nombre" label="Nombre" placeholder="Oud Satin Mood EDP" autoComplete="off" error={errores.nombre} />

        <div className="grid gap-gutter-md sm:grid-cols-2">
          <Selector name="marcaId" label="Marca" error={errores.marca ?? errores.marcaId}>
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
          <Selector name="genero" label="Género" error={errores.genero}>
            <option value="" disabled>
              Elige…
            </option>
            {Object.entries(GENERO_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Selector>
          <Selector name="categoria" label="Categoría" error={errores.categoria}>
            <option value="" disabled>
              Elige…
            </option>
            {Object.entries(CATEGORIA_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Selector>
        </div>

        <div className="grid gap-gutter-md sm:grid-cols-2">
          <Input name="etiqueta" label="Etiqueta (opcional)" placeholder="Best Seller, Nuevo, Exclusivo" autoComplete="off" error={errores.etiqueta} />
          <Input name="acordes" label="Acordes (opcional)" placeholder="Rosa · Oud · Vainilla" autoComplete="off" error={errores.acordes} />
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <label htmlFor="descripcion" className="font-sans text-label-sm uppercase text-on-surface-variant">
            Descripción (opcional)
          </label>
          <textarea id="descripcion" name="descripcion" rows={4} className={cn("py-2", claseCampo(errores.descripcion))} />
          {errores.descripcion && <p role="alert" className="text-body-md text-error">{errores.descripcion}</p>}
        </div>

        <fieldset className="space-y-gutter-sm">
          <legend className="font-sans text-label-sm uppercase text-on-surface-variant">Momento de uso (opcional)</legend>
          <div className="flex flex-wrap gap-gutter-lg">
            {Object.entries(MOMENTO_LABEL).map(([k, v]) => (
              <label key={k} className="flex items-center gap-2 text-body-md">
                <input type="checkbox" name="momentos" value={k} className="h-4 w-4 accent-primary" />
                {v}
              </label>
            ))}
          </div>
          {errores.momentos && <p role="alert" className="text-body-md text-error">{errores.momentos}</p>}
        </fieldset>
      </Card>

      <Card className="space-y-gutter-md">
        <h2 className="font-display text-title-lg">2. Presentación y precio</h2>
        <p className="text-body-md text-on-surface-variant">
          Indica el frasco sellado, cuántas unidades ingresan ahora y su precio. Si no vendes el frasco sellado, deja ml y precio en blanco.
        </p>
        <div className="grid gap-gutter-md sm:grid-cols-3">
          <Input name="frascoMl" label="Frasco: ml" inputMode="numeric" placeholder="100" autoComplete="off" error={errores.frascoMl} />
          <Input name="frascoUnidades" label="Unidades ingresadas" inputMode="numeric" placeholder="15" autoComplete="off" error={errores.frascoUnidades} />
          <Input name="frascoPrecio" label="Precio S/" inputMode="decimal" autoComplete="off" error={errores.frascoPrecio} />
        </div>

        <fieldset className="space-y-gutter-md border-t border-outline-subtle pt-gutter-md">
          <legend className="font-sans text-label-sm uppercase text-on-surface-variant">¿Tiene presentaciones de mayor ml?</legend>
          <div className="flex gap-gutter-lg">
            <label className="flex items-center gap-2 text-body-md">
              <input type="radio" name="vendeMas" checked={masFrascos} onChange={() => elegirMasFrascos(true)} className="h-4 w-4 accent-primary" />
              Sí
            </label>
            <label className="flex items-center gap-2 text-body-md">
              <input type="radio" name="vendeMas" checked={!masFrascos} onChange={() => elegirMasFrascos(false)} className="h-4 w-4 accent-primary" />
              No
            </label>
          </div>
          {masFrascos && (
            <div className="space-y-gutter-md">
              {extras.map((f, i) => (
                <div key={f.id} className="grid items-start gap-gutter-md sm:grid-cols-[1fr_1fr_1fr_auto]">
                  <Input label="ml" inputMode="numeric" placeholder="200" autoComplete="off" value={f.ml} onChange={(e) => cambiarFila(f.id, "ml", e.target.value)} error={errores[`extras.${i}.ml`]} />
                  <Input label="Unidades ingresadas" inputMode="numeric" autoComplete="off" value={f.unidades} onChange={(e) => cambiarFila(f.id, "unidades", e.target.value)} error={errores[`extras.${i}.unidades`]} />
                  <Input label="Precio S/" inputMode="decimal" autoComplete="off" value={f.precio} onChange={(e) => cambiarFila(f.id, "precio", e.target.value)} error={errores[`extras.${i}.precio`]} />
                  <Button type="button" variant="outline" size="sm" className="sm:mt-7" onClick={() => setExtras((l) => l.filter((x) => x.id !== f.id))}>
                    Quitar
                  </Button>
                </div>
              ))}
              {extras.length < 5 && (
                <Button type="button" variant="outline" size="sm" onClick={agregarFila}>
                  + Agregar otro tamaño
                </Button>
              )}
              {(errores.extras || errores.masFrascos) && (
                <p role="alert" className="text-body-md text-error">{errores.extras ?? errores.masFrascos}</p>
              )}
            </div>
          )}
        </fieldset>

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
              <Input name="decant10Precio" label="Decant 10 ml: precio S/" inputMode="decimal" autoComplete="off" error={errores.decant10Precio} />
              <Input name="decant5Precio" label="Decant 5 ml: precio S/" inputMode="decimal" autoComplete="off" error={errores.decant5Precio} />
            </div>
          )}
          {errores.decant && <p role="alert" className="text-body-md text-error">{errores.decant}</p>}
        </fieldset>
        {errores.presentaciones && <p role="alert" className="text-body-md text-error">{errores.presentaciones}</p>}
      </Card>

      {mensaje && (
        <p role="alert" data-testid="producto-error" className="rounded-sm border border-error p-gutter-sm text-body-md text-error">
          {mensaje}
        </p>
      )}
      <Button type="submit" loading={pendiente}>
        Crear perfume
      </Button>
    </form>
  );
}