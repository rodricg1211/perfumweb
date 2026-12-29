"use client";
import { BotonEliminarProducto } from "./BotonEliminarProducto";
import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { Card } from "@/components/ui";
import { CATEGORIA_LABEL, GENERO_LABEL, type CategoriaKey } from "@/lib/catalog-types";
import { formatSoles } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { ProductoAdminFila } from "@/server/productos-admin";
import { BotonVisibilidad } from "./BotonVisibilidad";
import { ProductImage } from "@/components/catalog/ProductImage";

const fecha = (iso: string) =>
  new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", dateStyle: "short" }).format(new Date(iso));

const norm = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const selectClase =
  "h-11 rounded-sm border border-outline-subtle bg-surface-container px-3 text-body-md focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary";

export function TablaProductos({ productos }: { productos: ProductoAdminFila[] }) {
  const [q, setQ] = useState("");
  const [tipo, setTipo] = useState<"" | CategoriaKey>("");
  const [disp, setDisp] = useState<"" | "visible" | "oculto">("");

  const filtrados = useMemo(() => {
    const t = norm(q.trim());
    return productos.filter((p) => {
      if (t && !norm(`${p.marca} ${p.nombre}`).includes(t)) return false;
      if (tipo && p.categoria !== tipo) return false;
      if (disp === "visible" && !p.activo) return false;
      if (disp === "oculto" && p.activo) return false;
      return true;
    });
  }, [productos, q, tipo, disp]);

  return (
    <div className="space-y-gutter-md">
      <div className="grid gap-gutter-sm sm:grid-cols-[1fr_auto_auto]">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar perfume…"
          aria-label="Buscar perfume"
          className={cn(selectClase, "w-full")}
        />
        <select value={tipo} onChange={(e) => setTipo(e.target.value as "" | CategoriaKey)} aria-label="Tipo" className={selectClase}>
          <option value="">Tipo (todos)</option>
          {(Object.keys(CATEGORIA_LABEL) as CategoriaKey[]).map((k) => (
            <option key={k} value={k}>
              {CATEGORIA_LABEL[k]}
            </option>
          ))}
        </select>
        <select
          value={disp}
          onChange={(e) => setDisp(e.target.value as "" | "visible" | "oculto")}
          aria-label="Disponibilidad"
          className={selectClase}
        >
          <option value="">Disponibilidad (todas)</option>
          <option value="visible">Visible</option>
          <option value="oculto">Oculto</option>
        </select>
      </div>

      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[860px] text-left text-body-md">
          <thead className="border-b border-outline-subtle font-sans text-label-sm uppercase text-on-surface-variant">
            <tr>
              <th className="px-4 py-3">Perfume</th>
              <th className="px-4 py-3">Tipo</th>
              <th className="px-4 py-3">Precio</th>
              <th className="px-4 py-3 text-right">Stock libre</th>
              <th className="px-4 py-3">Tienda</th>
            </tr>
          </thead>
          <tbody>
            {filtrados.map((p) => (
              <Fragment key={p.id}>
                <tr data-testid="fila-producto" className={cn("border-t border-outline-subtle", !p.activo && "bg-surface")}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-gutter-md">
                      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-sm bg-surface-container">
                        <ProductImage src={p.imagen} alt={p.nombre} sizes="48px" />
                      </span>
                      <div>
                        <span className="block font-sans text-label-sm uppercase text-on-surface-variant">{p.marca}</span>
                        <span className={cn("font-display text-title-lg", !p.activo && "text-on-surface-variant")}>{p.nombre}</span>
                        {p.destacado && <span className="ml-2 font-sans text-label-sm uppercase text-primary-foreground">★ Destacado</span>}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {CATEGORIA_LABEL[p.categoria]} / {GENERO_LABEL[p.genero]}
                  </td>
                  <td className="px-4 py-3">
                    <ul className="space-y-0.5">
                      {p.presentaciones.map((x) => (
                        <li key={x.id} className={cn(!x.activa && "text-on-surface-variant line-through")}>
                          {x.nombre} · <span data-price>{formatSoles(x.precio)}</span>
                        </li>
                      ))}
                      {p.presentaciones.length === 0 && <li className="text-on-surface-variant">Sin presentaciones</li>}
                    </ul>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className={cn(p.frascosLibres === 0 && "text-error")}>
                      {p.frascosLibres} {p.frascosLibres === 1 ? "frasco" : "frascos"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("mb-1 block font-sans text-label-sm uppercase", p.activo ? "text-on-surface" : "text-error")}>
                      {p.activo ? "Visible" : "Oculto"}
                    </span>
                    <BotonVisibilidad productoId={p.id} activo={p.activo} />
                    <Link
                      href={`/admin/productos/${p.id}/editar`}
                      className="mt-2 block font-sans text-label-sm uppercase underline hover:text-primary-foreground"
                      aria-label={`Editar ${p.nombre}`}
                    >
                      ✎ Editar / + Lote
                    </Link>
                    <div className="mt-2">
                      <BotonEliminarProducto productoId={p.id} nombre={p.nombre} />
                    </div>
                  </td>
                </tr>
                <tr className={cn(!p.activo && "bg-surface")}>
                  <td colSpan={5} className="px-4 pb-4 pt-0">
                    {p.lotes.length === 0 ? (
                      <p className="rounded-sm bg-surface-container px-3 py-2 text-body-md text-on-surface-variant">Sin lotes todavía.</p>
                    ) : (
                      <table className="w-full rounded-sm bg-surface-container text-left text-body-md" data-testid="lotes-producto">
                        <thead className="font-sans text-label-sm uppercase text-on-surface-variant">
                          <tr>
                            <th className="px-3 py-2">Lote</th>
                            <th className="px-3 py-2">Ingreso</th>
                            <th className="px-3 py-2 text-right">ml/frasco</th>
                            <th className="px-3 py-2 text-right">Stock</th>
                          </tr>
                        </thead>
                        <tbody>
                          {p.lotes.map((l) => (
                            <tr key={l.id} className="border-t border-outline-subtle">
                              <td className="px-3 py-2 font-mono">{l.codigo}</td>
                              <td className="px-3 py-2 text-on-surface-variant">{fecha(l.fechaIngreso)}</td>
                              <td className="px-3 py-2 text-right">{l.mlPorFrasco} ml</td>
                              <td className="px-3 py-2 text-right">
                                {l.unidadesSelladas}
                                {l.unidadesReservadas > 0 && (
                                  <span className="text-on-surface-variant"> ({l.unidadesReservadas} reservados)</span>
                                )}
                                {l.mlAbierto > 0 && <span className="text-on-surface-variant"> · {l.mlAbierto} ml abiertos</span>}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </td>
                </tr>
              </Fragment>
            ))}
            {filtrados.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-on-surface-variant">
                  Ningún perfume coincide con la búsqueda.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}