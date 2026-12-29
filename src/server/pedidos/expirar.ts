/**
 * Pedidos vencidos: si el cliente no envió el pago a tiempo (expiraEn),
 * el pedido pasa a EXPIRADO y su stock reservado vuelve a estar disponible.
 *
 * Se ejecuta de forma automática antes de crear cada pedido y también desde
 * /api/jobs/expirar (para llamarlo con un cron cada pocos minutos).
 */
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { liberacionDeItem } from "./reserva";

export async function liberarPedidosExpirados(ahora = new Date()): Promise<number> {
  return db.$transaction(
    async (tx) => {
      // Bloqueamos los pedidos vencidos: si dos procesos corren a la vez, el segundo no libera dos veces
      const vencidos = await tx.$queryRaw<{ id: number }[]>(Prisma.sql`
        SELECT id FROM pedidos
        WHERE estado = 'PENDIENTE' AND expiraEn < ${ahora}
        ORDER BY id ASC
        LIMIT 50
        FOR UPDATE
      `);
      const ids = vencidos.map((p) => Number(p.id));
      if (ids.length === 0) return 0;

      const pedidos = await tx.pedido.findMany({
        where: { id: { in: ids } },
        select: {
          id: true,
          items: {
            select: { cantidad: true, loteId: true, presentacion: { select: { tipo: true, ml: true } } },
          },
        },
      });

      // Cuánto devolver a cada lote
      const porLote = new Map<number, { unidades: number; ml: number }>();
      const movimientos: Prisma.MovimientoInventarioCreateManyInput[] = [];

      for (const pedido of pedidos) {
        for (const item of pedido.items) {
          if (item.loteId == null) continue;
          const lib = liberacionDeItem({ tipo: item.presentacion.tipo, ml: item.presentacion.ml, cantidad: item.cantidad });
          const acc = porLote.get(item.loteId) ?? { unidades: 0, ml: 0 };
          acc.unidades += lib.unidades;
          acc.ml += lib.ml;
          porLote.set(item.loteId, acc);
          movimientos.push({
            loteId: item.loteId,
            tipo: "LIBERACION",
            unidades: lib.unidades,
            ml: lib.ml,
            motivo: "Pedido expirado sin pago",
            pedidoId: pedido.id,
          });
        }
      }

      // Bloquear lotes en orden de id (igual que al crear pedidos) y devolver el stock
      const loteIds = [...porLote.keys()].sort((a, b) => a - b);
      if (loteIds.length > 0) {
        await tx.$queryRaw(Prisma.sql`SELECT id FROM lotes WHERE id IN (${Prisma.join(loteIds)}) ORDER BY id ASC FOR UPDATE`);
        for (const loteId of loteIds) {
          const { unidades, ml } = porLote.get(loteId)!;
          await tx.$executeRaw(Prisma.sql`
            UPDATE lotes
            SET unidadesReservadas = GREATEST(0, unidadesReservadas - ${unidades}),
                mlReservado = GREATEST(0, mlReservado - ${ml})
            WHERE id = ${loteId}
          `);
        }
      }

      if (movimientos.length > 0) await tx.movimientoInventario.createMany({ data: movimientos });

      await tx.pedido.updateMany({ where: { id: { in: ids }, estado: "PENDIENTE" }, data: { estado: "EXPIRADO" } });
      await tx.pedidoEvento.createMany({
        data: ids.map((pedidoId) => ({
          pedidoId,
          estadoAnterior: "PENDIENTE" as const,
          estadoNuevo: "EXPIRADO" as const,
          nota: "Venció el plazo de pago",
        })),
      });

      return ids.length;
    },
    { maxWait: 5000, timeout: 15000 },
  );
}