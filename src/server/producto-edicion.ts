/** Datos de un perfume para su pantalla de edición (solo Admin). Sin caché. */
import { db } from "@/lib/db";
import type { CategoriaKey, GeneroKey, MomentoKey } from "@/lib/catalog-types";

export interface LoteEdicion {
  id: number;
  codigo: string;
  mlPorFrasco: number;
  unidadesSelladas: number;
  unidadesReservadas: number;
  mlAbierto: number;
  fechaIngreso: string; // ISO
}

export interface ProductoEdicion {
  id: number;
  nombre: string;
  marca: string;
  marcaId: number;
  genero: GeneroKey;
  categoria: CategoriaKey;
  etiqueta: string;
  acordes: string;
  descripcion: string;
  momentos: MomentoKey[];
  destacado: boolean;
  activo: boolean;
  /** Frascos ya creados (para cambiar precio o dejar de venderlos). */
  frascos: { id: number; ml: number; precio: number; activa: boolean }[];
  /** Decants: vende si alguno está activo. */
  decant10: { precio: number; activa: boolean } | null;
  decant5: { precio: number; activa: boolean } | null;
  /** Tamaños de frasco que ya tienen presentación (y su precio). */
  tamanos: { ml: number; precio: number }[];
  lotes: LoteEdicion[];
  imagenes: { id: number; url: string; principal: boolean }[];
}

export async function getProductoEdicion(id: number): Promise<ProductoEdicion | null> {
  const p = await db.producto.findUnique({
    where: { id },
    select: {
      id: true,
      nombre: true,
      activo: true,
      marcaId: true,
      genero: true,
      categoria: true,
      etiqueta: true,
      acordes: true,
      descripcion: true,
      destacado: true,
      momentos: { select: { momento: true } },
      imagenes: { orderBy: [{ principal: "desc" }, { orden: "asc" }], select: { id: true, url: true, principal: true } },
      marca: { select: { nombre: true } },
      presentaciones: { orderBy: [{ tipo: "asc" }, { ml: "asc" }], select: { id: true, tipo: true, ml: true, precio: true, activa: true } },
      lotes: {
        where: { activo: true },
        orderBy: { fechaIngreso: "desc" },
        select: { id: true, codigo: true, mlPorFrasco: true, unidadesSelladas: true, unidadesReservadas: true, mlAbierto: true, fechaIngreso: true },
      },
    },
  });
  if (!p) return null;
  const frascos = p.presentaciones.filter((x) => x.tipo === "FRASCO");
  const decant = (ml: number) => {
    const x = p.presentaciones.find((y) => y.tipo === "DECANT" && y.ml === ml);
    return x ? { precio: Number(x.precio), activa: x.activa } : null;
  };
  return {
    id: p.id,
    nombre: p.nombre,
    marca: p.marca.nombre,
    marcaId: p.marcaId,
    genero: p.genero,
    categoria: p.categoria,
    etiqueta: p.etiqueta ?? "",
    acordes: p.acordes ?? "",
    descripcion: p.descripcion ?? "",
    momentos: p.momentos.map((m) => m.momento),
    destacado: p.destacado,
    activo: p.activo,
    frascos: frascos.map((x) => ({ id: x.id, ml: x.ml, precio: Number(x.precio), activa: x.activa })),
    decant10: decant(10),
    decant5: decant(5),
    imagenes: p.imagenes,
    tamanos: frascos.filter((x) => x.activa).map((x) => ({ ml: x.ml, precio: Number(x.precio) })),
    lotes: p.lotes.map((l) => ({ ...l, fechaIngreso: l.fechaIngreso.toISOString() })),
  };
}