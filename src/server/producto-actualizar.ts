/** Editar y eliminar perfumes (solo Admin). Todo en una transacción, con auditoría. */
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { slugify } from "@/lib/producto-validacion";
import type { EdicionValida } from "@/lib/producto-edicion-validacion";
import { borrarImagen } from "./imagenes";
export type ResultadoProducto = { ok: true; mensaje?: string } | { ok: false; mensaje: string };

const OPCIONES_TX = { maxWait: 5000, timeout: 15000 } as const;

export async function actualizarProducto(d: EdicionValida, usuarioId: number): Promise<ResultadoProducto> {
  try {
    return await db.$transaction(async (tx): Promise<ResultadoProducto> => {
      const producto = await tx.producto.findUnique({
        where: { id: d.productoId },
        select: { id: true, nombre: true, presentaciones: { select: { id: true, tipo: true, ml: true, precio: true } } },
      });
      if (!producto) return { ok: false, mensaje: "El perfume no existe." };

      // Marca: la elegida, o la nueva (si ya existe con ese nombre, se reutiliza)
      let marcaId: number;
      if (d.marcaId != null) {
        const m = await tx.marca.findUnique({ where: { id: d.marcaId }, select: { id: true } });
        if (!m) return { ok: false, mensaje: "La marca no existe." };
        marcaId = m.id;
      } else {
        const slugMarca = slugify(d.marcaNueva);
        const existente = await tx.marca.findFirst({ where: { OR: [{ slug: slugMarca }, { nombre: d.marcaNueva }] }, select: { id: true } });
        marcaId = existente ? existente.id : (await tx.marca.create({ data: { nombre: d.marcaNueva, slug: slugMarca }, select: { id: true } })).id;
      }

      // El slug (la dirección pública) no cambia aunque cambies el nombre: así no se rompen enlaces
      await tx.producto.update({
        where: { id: producto.id },
        data: {
          nombre: d.nombre,
          marcaId,
          genero: d.genero,
          categoria: d.categoria,
          descripcion: d.descripcion || null,
          etiqueta: d.etiqueta || null,
          acordes: d.acordes || null,
          destacado: d.destacado,
        },
      });
      await tx.productoMomento.deleteMany({ where: { productoId: producto.id } });
      if (d.momentos.length > 0) {
        await tx.productoMomento.createMany({ data: d.momentos.map((momento) => ({ productoId: producto.id, momento })) });
      }

      // Frascos existentes: precio y si se venden (solo de ESTE perfume)
      const propios = new Set(producto.presentaciones.filter((p) => p.tipo === "FRASCO").map((p) => p.id));
      for (const f of d.frascos) {
        if (!propios.has(f.presentacionId)) return { ok: false, mensaje: "Una presentación no pertenece a este perfume." };
        await tx.presentacion.update({ where: { id: f.presentacionId }, data: { precio: f.precio.toFixed(2), activa: f.activa } });
      }

      // Decants: Sí = crear o actualizar y activar; No = desactivar (no se borran: pueden estar en pedidos)
      const decants = [
        { ml: 10, precio: d.decant10Precio, sufijo: "D10", nombre: "Decant 10 ML" },
        { ml: 5, precio: d.decant5Precio, sufijo: "D5", nombre: "Decant 5 ML" },
      ];
      for (const x of decants) {
        const actual = producto.presentaciones.find((p) => p.tipo === "DECANT" && p.ml === x.ml);
        if (d.vendeDecant && x.precio != null) {
          if (actual) {
            await tx.presentacion.update({ where: { id: actual.id }, data: { precio: x.precio.toFixed(2), activa: true } });
          } else {
            await tx.presentacion.create({
              data: { productoId: producto.id, tipo: "DECANT", ml: x.ml, nombre: x.nombre, sku: `MN${producto.id}-${x.sufijo}`, precio: x.precio.toFixed(2) },
            });
          }
        } else if (actual) {
          await tx.presentacion.update({ where: { id: actual.id }, data: { activa: false } });
        }
      }

      await tx.auditoria.create({
        data: {
          usuarioId,
          accion: "producto.editar",
          entidad: "producto",
          entidadId: String(producto.id),
          detalle: { nombreAntes: producto.nombre, nombre: d.nombre, destacado: d.destacado, vendeDecant: d.vendeDecant },
        },
      });
      return { ok: true, mensaje: "Cambios guardados." };
    }, OPCIONES_TX);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { ok: false, mensaje: "Ya existe una marca o presentación con datos muy parecidos. Revisa los datos." };
    }
    console.error("actualizarProducto falló", e);
    return { ok: false, mensaje: "No se pudo guardar. Inténtalo de nuevo." };
  }
}

/**
 * Elimina un perfume por completo (presentaciones, lotes y su historial de stock).
 * Si ya aparece en algún pedido NO se borra: se pide ocultarlo, para no romper el historial de ventas.
 */
export async function eliminarProducto(productoId: number, usuarioId: number): Promise<ResultadoProducto> {
  try {
    const fotos = await db.productoImagen.findMany({ where: { productoId }, select: { url: true } });
    const r = await db.$transaction(async (tx): Promise<ResultadoProducto> => {
      const producto = await tx.producto.findUnique({
        where: { id: productoId },
        select: { id: true, nombre: true, slug: true },
      });
      if (!producto) return { ok: false, mensaje: "El perfume ya no existe." };

      const enPedidos = await tx.pedidoItem.count({
        where: { OR: [{ presentacion: { productoId } }, { lote: { productoId } }] },
      });
      if (enPedidos > 0) {
        return { ok: false, mensaje: "Este perfume ya aparece en pedidos, no se puede borrar sin perder el historial de ventas. Usa «Ocultar»." };
      }

      await tx.movimientoInventario.deleteMany({ where: { lote: { productoId } } });
      await tx.lote.deleteMany({ where: { productoId } });
      await tx.producto.delete({ where: { id: productoId } }); // presentaciones, momentos, notas e imágenes se borran en cascada

      await tx.auditoria.create({
        data: { usuarioId, accion: "producto.eliminar", entidad: "producto", entidadId: String(productoId), detalle: { nombre: producto.nombre, slug: producto.slug } },
      });
      return { ok: true, mensaje: `«${producto.nombre}» eliminado.` };
    }, OPCIONES_TX);
    if (r.ok) await Promise.all(fotos.map((f) => borrarImagen(f.url))); // ya sin perfume: se borran sus archivos
    return r;
  } catch (e) {
    console.error("eliminarProducto falló", e);
    return { ok: false, mensaje: "No se pudo eliminar el perfume. Inténtalo de nuevo." };
  }
}