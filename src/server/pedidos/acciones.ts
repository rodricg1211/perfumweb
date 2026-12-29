/**
 * Acciones del personal sobre un pedido. Cada una:
 *  - corre en UNA transacción;
 *  - bloquea la fila del pedido (FOR UPDATE), así dos personas no lo cambian a la vez
 *    ni choca con el vencimiento automático;
 *  - comprueba el estado actual DENTRO de la transacción;
 *  - deja historial (PedidoEvento) y auditoría.
 */
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { liberacionDeItem } from "./reserva";

export type ResultadoAccion = { ok: true } | { ok: false; mensaje: string };

type Tx = Prisma.TransactionClient;
const OPCIONES = { maxWait: 5000, timeout: 15000 } as const;

async function bloquearPedido(tx: Tx, codigo: string) {
  const filas = await tx.$queryRaw<{ id: number; estado: string }[]>(
    Prisma.sql`SELECT id, estado FROM pedidos WHERE codigo = ${codigo} FOR UPDATE`,
  );
  const f = filas[0];
  return f ? { id: Number(f.id), estado: String(f.estado) } : null;
}

function mensajeEstado(estado: string): string {
  if (estado === "EXPIRADO") return "El pedido ya venció y su stock fue liberado. Pide al cliente que haga un pedido nuevo.";
  if (estado === "CANCELADO") return "El pedido ya está cancelado.";
  if (estado === "ENTREGADO") return "El pedido ya fue entregado.";
  return "El estado del pedido cambió. Recarga la página para ver lo último.";
}

async function registrar(
  tx: Tx,
  args: { pedidoId: number; codigo: string; usuarioId: number; de: string; a: string; nota?: string; accion: string; detalle?: Prisma.InputJsonValue },
) {
  await tx.pedidoEvento.create({
    data: {
      pedidoId: args.pedidoId,
      estadoAnterior: args.de as never,
      estadoNuevo: args.a as never,
      usuarioId: args.usuarioId,
      nota: args.nota?.slice(0, 255) ?? null,
    },
  });
  await tx.auditoria.create({
    data: { usuarioId: args.usuarioId, accion: args.accion, entidad: "pedido", entidadId: args.codigo, detalle: args.detalle },
  });
}

/** Suma lo que cada lote tiene reservado por este pedido y bloquea esos lotes (en orden de id). */
async function cargarLotesDelPedido(tx: Tx, pedidoId: number) {
  const items = await tx.pedidoItem.findMany({
    where: { pedidoId },
    select: { cantidad: true, loteId: true, presentacion: { select: { tipo: true, ml: true } } },
  });
  const porLote = new Map<number, { unidades: number; ml: number }>();
  for (const it of items) {
    if (it.loteId == null) continue;
    const l = liberacionDeItem({ tipo: it.presentacion.tipo, ml: it.presentacion.ml, cantidad: it.cantidad });
    const acc = porLote.get(it.loteId) ?? { unidades: 0, ml: 0 };
    acc.unidades += l.unidades;
    acc.ml += l.ml;
    porLote.set(it.loteId, acc);
  }
  const ids = [...porLote.keys()].sort((a, b) => a - b);
  if (ids.length > 0) {
    await tx.$queryRaw(Prisma.sql`SELECT id FROM lotes WHERE id IN (${Prisma.join(ids)}) ORDER BY id ASC FOR UPDATE`);
  }
  return { ids, porLote };
}

/** Cancelación: el stock reservado vuelve a estar disponible. */
async function liberarStock(tx: Tx, pedidoId: number, usuarioId: number, motivo: string) {
  const { ids, porLote } = await cargarLotesDelPedido(tx, pedidoId);
  for (const loteId of ids) {
    const { unidades, ml } = porLote.get(loteId)!;
    await tx.$executeRaw(Prisma.sql`
      UPDATE lotes
      SET unidadesReservadas = GREATEST(0, unidadesReservadas - ${unidades}),
          mlReservado = GREATEST(0, mlReservado - ${ml})
      WHERE id = ${loteId}
    `);
  }
  if (ids.length > 0) {
    await tx.movimientoInventario.createMany({
      data: ids.map((loteId) => ({
        loteId,
        tipo: "LIBERACION" as const,
        unidades: porLote.get(loteId)!.unidades,
        ml: porLote.get(loteId)!.ml,
        motivo,
        pedidoId,
        usuarioId,
      })),
    });
  }
}

/** Entrega: el producto sale físicamente. Se descuenta del stock real y de lo reservado. */
async function descontarStock(tx: Tx, pedidoId: number, usuarioId: number, codigo: string) {
  const { ids, porLote } = await cargarLotesDelPedido(tx, pedidoId);
  for (const loteId of ids) {
    const { unidades, ml } = porLote.get(loteId)!;
    await tx.$executeRaw(Prisma.sql`
      UPDATE lotes
      SET unidadesSelladas = GREATEST(0, unidadesSelladas - ${unidades}),
          unidadesReservadas = GREATEST(0, unidadesReservadas - ${unidades}),
          mlAbierto = GREATEST(0, mlAbierto - ${ml}),
          mlReservado = GREATEST(0, mlReservado - ${ml})
      WHERE id = ${loteId}
    `);
  }
  // Los movimientos RESERVA ya restaron lo "disponible"; VENTA deja constancia de la salida sin volver a restar
  if (ids.length > 0) {
    await tx.movimientoInventario.createMany({
      data: ids.map((loteId) => ({
        loteId,
        tipo: "VENTA" as const,
        unidades: 0,
        ml: 0,
        motivo: `Entrega del pedido ${codigo}`,
        pedidoId,
        usuarioId,
      })),
    });
  }
}

const esDuplicado = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";

export async function verificarPago(codigo: string, numeroOperacion: string, usuarioId: number): Promise<ResultadoAccion> {
  try {
    return await db.$transaction(async (tx): Promise<ResultadoAccion> => {
      const p = await bloquearPedido(tx, codigo);
      if (!p) return { ok: false, mensaje: "El pedido no existe." };
      if (p.estado !== "PENDIENTE" && p.estado !== "PAGO_ENVIADO") return { ok: false, mensaje: mensajeEstado(p.estado) };

      const pago = await tx.pago.findFirst({
        where: { pedidoId: p.id, estado: "PENDIENTE" },
        orderBy: { id: "desc" },
        select: { id: true },
      });
      if (!pago) return { ok: false, mensaje: "Este pedido no tiene un pago pendiente." };

      const ahora = new Date();
      await tx.pago.update({
        where: { id: pago.id },
        data: { estado: "VERIFICADO", numeroOperacion, verificadoPorId: usuarioId, verificadoEn: ahora },
      });
      await tx.pedido.update({
        where: { id: p.id },
        data: { estado: "CONFIRMADO", confirmadoEn: ahora, confirmadoPorId: usuarioId },
      });
      await registrar(tx, {
        pedidoId: p.id,
        codigo,
        usuarioId,
        de: p.estado,
        a: "CONFIRMADO",
        nota: `Pago verificado · operación ${numeroOperacion}`,
        accion: "pedido.verificar_pago",
        detalle: { numeroOperacion },
      });
      return { ok: true };
    }, OPCIONES);
  } catch (e) {
    if (esDuplicado(e)) return { ok: false, mensaje: "Ese número de operación ya fue usado en otro pedido. Revisa la captura." };
    console.error("verificarPago falló", e);
    return { ok: false, mensaje: "No se pudo verificar el pago. Inténtalo de nuevo." };
  }
}

export async function avanzarPedido(codigo: string, accion: "PREPARAR" | "ENTREGAR", usuarioId: number): Promise<ResultadoAccion> {
  const requerido = accion === "PREPARAR" ? "CONFIRMADO" : "PREPARANDO";
  const nuevo = accion === "PREPARAR" ? "PREPARANDO" : "ENTREGADO";
  try {
    return await db.$transaction(async (tx): Promise<ResultadoAccion> => {
      const p = await bloquearPedido(tx, codigo);
      if (!p) return { ok: false, mensaje: "El pedido no existe." };
      if (p.estado !== requerido) return { ok: false, mensaje: mensajeEstado(p.estado) };

      if (accion === "ENTREGAR") {
        await descontarStock(tx, p.id, usuarioId, codigo);
        await tx.pedido.update({ where: { id: p.id }, data: { estado: nuevo, entregadoEn: new Date() } });
      } else {
        await tx.pedido.update({ where: { id: p.id }, data: { estado: nuevo } });
      }
      await registrar(tx, {
        pedidoId: p.id,
        codigo,
        usuarioId,
        de: p.estado,
        a: nuevo,
        accion: accion === "PREPARAR" ? "pedido.preparar" : "pedido.entregar",
      });
      return { ok: true };
    }, OPCIONES);
  } catch (e) {
    console.error("avanzarPedido falló", e);
    return { ok: false, mensaje: "No se pudo actualizar el pedido. Inténtalo de nuevo." };
  }
}

export async function cancelarPedido(codigo: string, motivo: string, usuarioId: number): Promise<ResultadoAccion> {
  try {
    return await db.$transaction(async (tx): Promise<ResultadoAccion> => {
      const p = await bloquearPedido(tx, codigo);
      if (!p) return { ok: false, mensaje: "El pedido no existe." };
      if (!["PENDIENTE", "PAGO_ENVIADO", "CONFIRMADO"].includes(p.estado)) return { ok: false, mensaje: mensajeEstado(p.estado) };

      await liberarStock(tx, p.id, usuarioId, `Pedido ${codigo} cancelado`);
      await tx.pago.updateMany({ where: { pedidoId: p.id, estado: "PENDIENTE" }, data: { estado: "RECHAZADO", notas: "Pedido cancelado" } });
      await tx.pedido.update({ where: { id: p.id }, data: { estado: "CANCELADO", motivoCancelacion: motivo } });

      const yaPagado = p.estado === "CONFIRMADO";
      await registrar(tx, {
        pedidoId: p.id,
        codigo,
        usuarioId,
        de: p.estado,
        a: "CANCELADO",
        nota: yaPagado ? `${motivo} · Pago ya verificado: devolver el dinero` : motivo,
        accion: "pedido.cancelar",
        detalle: { motivo, pagoYaVerificado: yaPagado },
      });
      return { ok: true };
    }, OPCIONES);
  } catch (e) {
    console.error("cancelarPedido falló", e);
    return { ok: false, mensaje: "No se pudo cancelar el pedido. Inténtalo de nuevo." };
  }
}