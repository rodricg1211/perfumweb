/** Fotos de un perfume: subir, elegir la principal y eliminar (solo Admin). */
import { db } from "@/lib/db";
import { MAX_IMAGENES } from "@/lib/imagen-validacion";
import { borrarImagen, guardarImagen, procesarImagen } from "./imagenes";

export type ResultadoImagen = { ok: true } | { ok: false; mensaje: string };

export async function subirImagen(productoId: number, bytes: Uint8Array, usuarioId: number): Promise<ResultadoImagen> {
  const producto = await db.producto.findUnique({ where: { id: productoId }, select: { id: true, nombre: true } });
  if (!producto) return { ok: false, mensaje: "El perfume no existe." };
  const cantidad = await db.productoImagen.count({ where: { productoId } });
  if (cantidad >= MAX_IMAGENES) return { ok: false, mensaje: `Máximo ${MAX_IMAGENES} fotos por perfume.` };

  let webp: Buffer;
  try {
    webp = await procesarImagen(bytes);
  } catch {
    return { ok: false, mensaje: "No se pudo leer la imagen. Prueba con otra foto (JPG, PNG o WebP)." };
  }

  const url = await guardarImagen(productoId, webp);
  try {
    await db.$transaction(async (tx) => {
      const ultima = await tx.productoImagen.aggregate({ where: { productoId }, _max: { orden: true } });
      const total = await tx.productoImagen.count({ where: { productoId } });
      await tx.productoImagen.create({
        data: { productoId, url, alt: producto.nombre, orden: (ultima._max.orden ?? 0) + 1, principal: total === 0 },
      });
      await tx.auditoria.create({
        data: { usuarioId, accion: "imagen.subir", entidad: "producto", entidadId: String(productoId), detalle: { url } },
      });
    });
  } catch (e) {
    await borrarImagen(url); // no dejar archivos huérfanos
    console.error("subirImagen falló", e);
    return { ok: false, mensaje: "No se pudo guardar la foto. Inténtalo de nuevo." };
  }
  return { ok: true };
}

export async function hacerPrincipal(imagenId: number, usuarioId: number): Promise<ResultadoImagen> {
  try {
    return await db.$transaction(async (tx): Promise<ResultadoImagen> => {
      const img = await tx.productoImagen.findUnique({ where: { id: imagenId }, select: { id: true, productoId: true } });
      if (!img) return { ok: false, mensaje: "La foto ya no existe." };
      await tx.productoImagen.updateMany({ where: { productoId: img.productoId }, data: { principal: false } });
      await tx.productoImagen.update({ where: { id: img.id }, data: { principal: true } });
      await tx.auditoria.create({
        data: { usuarioId, accion: "imagen.principal", entidad: "producto", entidadId: String(img.productoId), detalle: { imagenId } },
      });
      return { ok: true };
    });
  } catch (e) {
    console.error("hacerPrincipal falló", e);
    return { ok: false, mensaje: "No se pudo cambiar la foto principal." };
  }
}

export async function eliminarImagen(imagenId: number, usuarioId: number): Promise<ResultadoImagen> {
  let url: string;
  try {
    url = await db.$transaction(async (tx) => {
      const img = await tx.productoImagen.findUnique({ where: { id: imagenId } });
      if (!img) throw new Error("NO_EXISTE");
      await tx.productoImagen.delete({ where: { id: img.id } });
      if (img.principal) {
        // otra foto pasa a ser la principal
        const siguiente = await tx.productoImagen.findFirst({ where: { productoId: img.productoId }, orderBy: { orden: "asc" } });
        if (siguiente) await tx.productoImagen.update({ where: { id: siguiente.id }, data: { principal: true } });
      }
      await tx.auditoria.create({
        data: { usuarioId, accion: "imagen.eliminar", entidad: "producto", entidadId: String(img.productoId), detalle: { url: img.url } },
      });
      return img.url;
    });
  } catch (e) {
    if (e instanceof Error && e.message === "NO_EXISTE") return { ok: false, mensaje: "La foto ya no existe." };
    console.error("eliminarImagen falló", e);
    return { ok: false, mensaje: "No se pudo eliminar la foto." };
  }
  await borrarImagen(url);
  return { ok: true };
}