"use server";

import { updateTag } from "next/cache";
import { requerirAdmin } from "@/server/auth/sesion";
import { eliminarImagen, hacerPrincipal, subirImagen, type ResultadoImagen } from "@/server/producto-imagenes";
import { MAX_BYTES, detectarFormato } from "@/lib/imagen-validacion";

const idValido = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v > 0;

export async function subirImagenAction(formData: FormData): Promise<ResultadoImagen> {
  const admin = await requerirAdmin(); // solo Admin, comprobado en el servidor
  const productoId = Number(formData.get("productoId"));
  const archivo = formData.get("archivo");
  if (!idValido(productoId) || !(archivo instanceof File)) return { ok: false, mensaje: "Datos no válidos." };
  if (archivo.size === 0) return { ok: false, mensaje: "El archivo está vacío." };
  if (archivo.size > MAX_BYTES) return { ok: false, mensaje: "La foto pesa demasiado (máximo 4 MB)." };

  const bytes = new Uint8Array(await archivo.arrayBuffer());
  if (!detectarFormato(bytes)) return { ok: false, mensaje: "Formato no permitido. Usa JPG, PNG o WebP." };

  const r = await subirImagen(productoId, bytes, admin.id);
  if (r.ok) updateTag("catalogo");
  return r;
}

export async function hacerPrincipalAction(imagenId: unknown): Promise<ResultadoImagen> {
  const admin = await requerirAdmin();
  if (!idValido(imagenId)) return { ok: false, mensaje: "Datos no válidos." };
  const r = await hacerPrincipal(imagenId, admin.id);
  if (r.ok) updateTag("catalogo");
  return r;
}

export async function eliminarImagenAction(imagenId: unknown): Promise<ResultadoImagen> {
  const admin = await requerirAdmin();
  if (!idValido(imagenId)) return { ok: false, mensaje: "Datos no válidos." };
  const r = await eliminarImagen(imagenId, admin.id);
  if (r.ok) updateTag("catalogo");
  return r;
}