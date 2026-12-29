"use server";

import { updateTag } from "next/cache";
import { requerirStaff } from "@/server/auth/sesion";
import { REGEX_CODIGO } from "@/server/pedidos/codigo";
import { avanzarPedido, cancelarPedido, verificarPago, type ResultadoAccion } from "@/server/pedidos/acciones";
import { validarMotivo, validarOperacion } from "@/lib/pedido-acciones";

// Cada acción vuelve a comprobar la sesión: ocultar un botón NO es seguridad.
async function iniciar(codigo: unknown) {
  const usuario = await requerirStaff();
  if (typeof codigo !== "string" || !REGEX_CODIGO.test(codigo)) return null;
  return { usuario, codigo };
}

const INVALIDO: ResultadoAccion = { ok: false, mensaje: "Pedido no válido." };

export async function verificarPagoAction(codigo: unknown, entrada: unknown): Promise<ResultadoAccion> {
  const ctx = await iniciar(codigo);
  if (!ctx) return INVALIDO;
  const v = validarOperacion(entrada);
  if (!v.ok) return v;
  return verificarPago(ctx.codigo, v.numeroOperacion, ctx.usuario.id);
}

export async function prepararPedidoAction(codigo: unknown): Promise<ResultadoAccion> {
  const ctx = await iniciar(codigo);
  if (!ctx) return INVALIDO;
  return avanzarPedido(ctx.codigo, "PREPARAR", ctx.usuario.id);
}

export async function entregarPedidoAction(codigo: unknown): Promise<ResultadoAccion> {
  const ctx = await iniciar(codigo);
  if (!ctx) return INVALIDO;
  return avanzarPedido(ctx.codigo, "ENTREGAR", ctx.usuario.id);
}

export async function cancelarPedidoAction(codigo: unknown, entrada: unknown): Promise<ResultadoAccion> {
  const ctx = await iniciar(codigo);
  if (!ctx) return INVALIDO;
  const v = validarMotivo(entrada);
  if (!v.ok) return v;
  const r = await cancelarPedido(ctx.codigo, v.motivo, ctx.usuario.id);
  if (r.ok) updateTag("catalogo"); // el stock volvió: refresca el catálogo público
  return r;
}