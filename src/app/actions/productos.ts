"use server";
import { actualizarProducto, eliminarProducto } from "@/server/producto-actualizar";
import { validarEdicion } from "@/lib/producto-edicion-validacion";
import { updateTag } from "next/cache";
import { requerirAdmin } from "@/server/auth/sesion";
import { cambiarVisibilidad } from "@/server/productos-admin";
import { crearProducto } from "@/server/productos-crear";
import { validarProducto } from "@/lib/producto-validacion";
import type { ResultadoAccion } from "@/server/pedidos/acciones";

export async function cambiarVisibilidadAction(productoId: unknown, activo: unknown): Promise<ResultadoAccion> {
  const admin = await requerirAdmin(); // solo Admin, comprobado en el servidor
  if (typeof productoId !== "number" || !Number.isInteger(productoId) || productoId <= 0 || typeof activo !== "boolean") {
    return { ok: false, mensaje: "Datos no válidos." };
  }
  const r = await cambiarVisibilidad(productoId, activo, admin.id);
  if (r.ok) updateTag("catalogo"); 
  return r;
}

export type RespuestaProducto = { ok: true; id: number } | { ok: false; errores: Record<string, string>; mensaje?: string };

export async function crearProductoAction(entrada: unknown): Promise<RespuestaProducto> {
  const admin = await requerirAdmin();
  const v = validarProducto(entrada);
  if (!v.ok) return { ok: false, errores: v.errores, mensaje: "Revisa los datos marcados en rojo." };

  const r = await crearProducto(v.datos, admin.id);
  if (!r.ok) return { ok: false, errores: {}, mensaje: r.mensaje };
  updateTag("catalogo"); // si nace con stock, queda visible en la tienda
  return { ok: true, id: r.id };
}
export type RespuestaEdicion = { ok: true; mensaje?: string } | { ok: false; errores: Record<string, string>; mensaje: string };

export async function actualizarProductoAction(entrada: unknown): Promise<RespuestaEdicion> {
  const admin = await requerirAdmin();
  const v = validarEdicion(entrada);
  if (!v.ok) return { ok: false, errores: v.errores, mensaje: "Revisa los datos marcados en rojo." };
  const r = await actualizarProducto(v.datos, admin.id);
  if (!r.ok) return { ok: false, errores: {}, mensaje: r.mensaje };
  updateTag("catalogo"); 
  return r;
}

export async function eliminarProductoAction(productoId: unknown): Promise<ResultadoAccion> {
  const admin = await requerirAdmin();
  if (typeof productoId !== "number" || !Number.isInteger(productoId) || productoId <= 0) {
    return { ok: false, mensaje: "Datos no válidos." };
  }
  const r = await eliminarProducto(productoId, admin.id);
  if (r.ok) updateTag("catalogo");
  return r.ok ? { ok: true } : { ok: false, mensaje: r.mensaje };
}