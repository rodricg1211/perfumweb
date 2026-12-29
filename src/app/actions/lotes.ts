"use server";

import { updateTag } from "next/cache";
import { requerirAdmin } from "@/server/auth/sesion";
import { agregarLote, ajustarLote, eliminarLote, type ResultadoLote } from "@/server/lotes-acciones";
import { validarAjuste, validarLote } from "@/lib/lote-validacion";

export type RespuestaLote = { ok: true; mensaje?: string } | { ok: false; mensaje: string; errores: Record<string, string> };

const conErrores = (r: ResultadoLote): RespuestaLote =>
  r.ok ? r : { ok: false, mensaje: r.mensaje, errores: r.errores ?? {} };

export async function agregarLoteAction(entrada: unknown): Promise<RespuestaLote> {
  const admin = await requerirAdmin(); // solo Admin
  const v = validarLote(entrada);
  if (!v.ok) return { ok: false, errores: v.errores, mensaje: "Revisa los datos marcados en rojo." };
  const r = await agregarLote(v.datos, admin.id);
  if (r.ok) updateTag("catalogo"); // hay stock nuevo: refresca el catálogo público
  return conErrores(r);
}

export async function ajustarLoteAction(entrada: unknown): Promise<RespuestaLote> {
  const admin = await requerirAdmin();
  const v = validarAjuste(entrada);
  if (!v.ok) return { ok: false, errores: v.errores, mensaje: "Revisa los datos marcados en rojo." };
  const r = await ajustarLote(v.datos, admin.id);
  if (r.ok) updateTag("catalogo");
  return conErrores(r);
}

export async function eliminarLoteAction(loteId: unknown): Promise<RespuestaLote> {
  const admin = await requerirAdmin();
  if (typeof loteId !== "number" || !Number.isInteger(loteId) || loteId <= 0) {
    return { ok: false, errores: {}, mensaje: "Datos no válidos." };
  }
  const r = await eliminarLote(loteId, admin.id);
  if (r.ok) updateTag("catalogo");
  return conErrores(r);
}