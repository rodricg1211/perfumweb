"use server";

import { headers } from "next/headers";
import { updateTag } from "next/cache";
import { validarPedido } from "@/server/pedidos/validacion";
import { crearPedido } from "@/server/pedidos/crear-pedido";
import { permitirPedido } from "@/server/pedidos/limite";

export type RespuestaPedido =
  | { ok: true; codigo: string }
  | { ok: false; errores: Record<string, string>; mensaje?: string };

export async function crearPedidoAction(entrada: unknown): Promise<RespuestaPedido> {
  // Trampa para bots: este campo está oculto
  const trampa = (entrada as { sitio_web?: unknown } | null)?.sitio_web;
  if (typeof trampa === "string" && trampa.trim() !== "") {
    return { ok: false, errores: {}, mensaje: "No pudimos procesar tu pedido." };
  }

  // Límite por IP (detrás de Cloudflare/Nginx llega en x-forwarded-for)
  const h = await headers();
  const ip = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "desconocida";
  if (!permitirPedido(ip)) {
    return { ok: false, errores: {}, mensaje: "Hiciste varios pedidos seguidos. Espera unos minutos o escríbenos por WhatsApp." };
  }

  const v = validarPedido(entrada);
  if (!v.ok) return { ok: false, errores: v.errores, mensaje: "Revisa los datos marcados en rojo." };

  const r = await crearPedido(v.datos);
  if (!r.ok) return { ok: false, errores: {}, mensaje: r.mensaje };

  // El stock cambió: refresca el catálogo guardado en caché
  updateTag("catalogo");
  return { ok: true, codigo: r.codigo };
}