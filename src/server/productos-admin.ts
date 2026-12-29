/** Productos para el panel (solo Admin). Sin caché. */
import { db } from "@/lib/db";
import { frascosDisponibles } from "@/lib/stock";
import type { CategoriaKey, GeneroKey } from "@/lib/catalog-types";
import type { ResultadoAccion } from "./pedidos/acciones";

export interface LoteAdminFila {
  id: number;
  codigo: string;
  mlPorFrasco: number;
  unidadesSelladas: number;
  unidadesReservadas: number;
  mlAbierto: number;
  fechaIngreso: string; // ISO
}

export interface ProductoAdminFila {
  id: number;
  slug: string;
  nombre: string;
  marca: string;
  categoria: CategoriaKey;
  genero: GeneroKey;
  activo: boolean;
  destacado: boolean;
  presentaciones: { id: number; nombre: string; precio: number; activa: boolean }[];
  /** Frascos sellados libres (suma de todos los tamaños). */
  frascosLibres: number;
  imagen: string | null; // foto principal
  lotes: LoteAdminFila[];
}

export async function listarProductosAdmin(): Promise<ProductoAdminFila[]> {
  const filas = await db.producto.findMany({
    orderBy: [{ activo: "desc" }, { nombre: "asc" }],
    select: {
      id: true,
      slug: true,
      nombre: true,
      categoria: true,
      genero: true,
      activo: true,
      destacado: true,
      marca: { select: { nombre: true } },
      imagenes: { orderBy: [{ principal: "desc" }, { orden: "asc" }], take: 1, select: { url: true } },
      presentaciones: { orderBy: [{ tipo: "asc" }, { ml: "desc" }], select: { id: true, nombre: true, precio: true, activa: true } },
      lotes: {
        where: { activo: true },
        orderBy: { fechaIngreso: "desc" },
        select: {
          id: true,
          codigo: true,
          fechaIngreso: true,
          mlPorFrasco: true,
          unidadesSelladas: true,
          unidadesReservadas: true,
          mlAbierto: true,
          mlReservado: true,
        },
      },
    },
  });

  return filas.map((p) => ({
    id: p.id,
    slug: p.slug,
    nombre: p.nombre,
    marca: p.marca.nombre,
    categoria: p.categoria,
    genero: p.genero,
    activo: p.activo,
    destacado: p.destacado,
    presentaciones: p.presentaciones.map((x) => ({ id: x.id, nombre: x.nombre, precio: Number(x.precio), activa: x.activa })),
    frascosLibres: frascosDisponibles(p.lotes),
    imagen: p.imagenes[0]?.url ?? null,
    lotes: p.lotes.map((l) => ({
      id: l.id,
      codigo: l.codigo,
      mlPorFrasco: l.mlPorFrasco,
      unidadesSelladas: l.unidadesSelladas,
      unidadesReservadas: l.unidadesReservadas,
      mlAbierto: l.mlAbierto,
      fechaIngreso: l.fechaIngreso.toISOString(),
    })),
  }));
}

/** Muestra u oculta un perfume en la tienda (no borra nada: se puede revertir). */
export async function cambiarVisibilidad(productoId: number, activo: boolean, usuarioId: number): Promise<ResultadoAccion> {
  try {
    return await db.$transaction(async (tx): Promise<ResultadoAccion> => {
      const r = await tx.producto.updateMany({ where: { id: productoId }, data: { activo } });
      if (r.count === 0) return { ok: false, mensaje: "El perfume no existe." };
      await tx.auditoria.create({
        data: {
          usuarioId,
          accion: activo ? "producto.mostrar" : "producto.ocultar",
          entidad: "producto",
          entidadId: String(productoId),
        },
      });
      return { ok: true };
    });
  } catch (e) {
    console.error("cambiarVisibilidad falló", e);
    return { ok: false, mensaje: "No se pudo actualizar el perfume. Inténtalo de nuevo." };
  }
}