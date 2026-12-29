/** Acciones sobre lotes (solo Admin). Todo en una transacción, con historial y auditoría. */
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { codigoLoteAuto } from "@/lib/producto-validacion";
import type { AjusteValido, LoteValido } from "@/lib/lote-validacion";

export type ResultadoLote =
  | { ok: true; mensaje?: string }
  | { ok: false; mensaje: string; errores?: Record<string, string> };

const OPCIONES_TX = { maxWait: 5000, timeout: 15000 } as const;

interface FilaLote {
  id: number;
  productoId: number;
  codigo: string;
  unidadesSelladas: number;
  unidadesReservadas: number;
  mlAbierto: number;
  mlReservado: number;
}

/** Bloquea el lote (SELECT ... FOR UPDATE) y devuelve su estado actual. */
async function bloquearLote(tx: Prisma.TransactionClient, loteId: number): Promise<FilaLote | null> {
  const filas = await tx.$queryRaw<FilaLote[]>(Prisma.sql`
    SELECT id, productoId, codigo, unidadesSelladas, unidadesReservadas, mlAbierto, mlReservado
    FROM lotes
    WHERE id = ${loteId} AND activo = 1
    FOR UPDATE
  `);
  return filas[0] ?? null;
}

/** Agrega un lote a un perfume. Si el tamaño (ml) no tiene presentación todavía, la crea con su precio. */
export async function agregarLote(d: LoteValido, usuarioId: number): Promise<ResultadoLote> {
  try {
    return await db.$transaction(async (tx): Promise<ResultadoLote> => {
      const producto = await tx.producto.findUnique({
        where: { id: d.productoId },
        select: { id: true, marca: { select: { nombre: true } } },
      });
      if (!producto) return { ok: false, mensaje: "El perfume no existe." };

      const presentacion = await tx.presentacion.findFirst({
        where: { productoId: producto.id, tipo: "FRASCO", ml: d.mlPorFrasco },
        select: { id: true, activa: true },
      });
      let creada = false;
      if (!presentacion) {
        if (d.precio == null || d.precio <= 0) {
          return {
            ok: false,
            mensaje: `Es un tamaño nuevo (${d.mlPorFrasco} ml): indica su precio.`,
            errores: { precio: "Tamaño nuevo: indica el precio" },
          };
        }
        await tx.presentacion.create({
          data: {
            productoId: producto.id,
            tipo: "FRASCO",
            ml: d.mlPorFrasco,
            nombre: `${d.mlPorFrasco} ML`,
            sku: `MN${producto.id}-${d.mlPorFrasco}ML`,
            precio: d.precio.toFixed(2),
          },
        });
        creada = true;
      } else if (!presentacion.activa) {
        await tx.presentacion.update({ where: { id: presentacion.id }, data: { activa: true } });
      }

      // Código: el escrito, o uno automático que no exista todavía
      let codigo = d.codigo;
      if (!codigo) {
        const base = codigoLoteAuto(producto.marca.nombre, d.mlPorFrasco);
        for (let i = 1; i <= 50 && !codigo; i++) {
          const candidato = i === 1 ? base : `${base}-${i}`;
          const existe = await tx.lote.findUnique({ where: { codigo: candidato }, select: { id: true } });
          if (!existe) codigo = candidato;
        }
        if (!codigo) return { ok: false, mensaje: "No se pudo generar el código del lote. Escribe uno." };
      }

      const lote = await tx.lote.create({
        data: {
          productoId: producto.id,
          codigo,
          mlPorFrasco: d.mlPorFrasco,
          unidadesSelladas: d.cantidad,
          costoPorFrasco: d.costoPorFrasco == null ? null : d.costoPorFrasco.toFixed(2),
        },
        select: { id: true },
      });
      await tx.movimientoInventario.create({
        data: { loteId: lote.id, tipo: "INGRESO", unidades: d.cantidad, ml: 0, motivo: `Ingreso de lote ${codigo}`, usuarioId },
      });
      await tx.auditoria.create({
        data: {
          usuarioId,
          accion: "lote.ingresar",
          entidad: "lote",
          entidadId: codigo,
          detalle: { productoId: producto.id, cantidad: d.cantidad, mlPorFrasco: d.mlPorFrasco, presentacionNueva: creada },
        },
      });
      return { ok: true, mensaje: `Lote ${codigo} agregado${creada ? ` (nueva presentación de ${d.mlPorFrasco} ml)` : ""}.` };
    }, OPCIONES_TX);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { ok: false, mensaje: "Ya existe un lote con ese código. Usa otro.", errores: { codigo: "Ese código ya existe" } };
    }
    console.error("agregarLote falló", e);
    return { ok: false, mensaje: "No se pudo guardar el lote. Inténtalo de nuevo." };
  }
}

/** Corrige las unidades selladas de un lote (conteo mal hecho, rotura, etc.) y deja el motivo en el historial. */
export async function ajustarLote(d: AjusteValido, usuarioId: number): Promise<ResultadoLote> {
  try {
    return await db.$transaction(async (tx): Promise<ResultadoLote> => {
      const lote = await bloquearLote(tx, d.loteId);
      if (!lote) return { ok: false, mensaje: "El lote no existe o ya fue eliminado." };
      if (d.unidades < lote.unidadesReservadas) {
        return {
          ok: false,
          mensaje: `No puede quedar por debajo de ${lote.unidadesReservadas} (reservadas por pedidos pendientes).`,
          errores: { unidades: `Mínimo ${lote.unidadesReservadas} (reservadas)` },
        };
      }
      const delta = d.unidades - lote.unidadesSelladas;
      if (delta === 0) return { ok: false, mensaje: "Esa ya es la cantidad actual.", errores: { unidades: "Sin cambios" } };

      await tx.lote.update({ where: { id: lote.id }, data: { unidadesSelladas: d.unidades } });
      await tx.movimientoInventario.create({
        data: { loteId: lote.id, tipo: "AJUSTE", unidades: delta, ml: 0, motivo: `Ajuste: ${d.motivo}`.slice(0, 255), usuarioId },
      });
      await tx.auditoria.create({
        data: {
          usuarioId,
          accion: "lote.ajustar",
          entidad: "lote",
          entidadId: lote.codigo,
          detalle: { antes: lote.unidadesSelladas, despues: d.unidades, motivo: d.motivo },
        },
      });
      return { ok: true, mensaje: `Lote ${lote.codigo}: ${lote.unidadesSelladas} → ${d.unidades} unidades.` };
    }, OPCIONES_TX);
  } catch (e) {
    console.error("ajustarLote falló", e);
    return { ok: false, mensaje: "No se pudo ajustar el lote. Inténtalo de nuevo." };
  }
}

/**
 * Elimina un lote. Si nunca se vendió, se borra del todo; si ya tiene pedidos, se desactiva
 * (para no romper el historial) y su stock se pone en 0. Con reservas pendientes no se puede.
 */
export async function eliminarLote(loteId: number, usuarioId: number): Promise<ResultadoLote> {
  try {
    return await db.$transaction(async (tx): Promise<ResultadoLote> => {
      const lote = await bloquearLote(tx, loteId);
      if (!lote) return { ok: false, mensaje: "El lote no existe o ya fue eliminado." };
      if (lote.unidadesReservadas > 0 || lote.mlReservado > 0) {
        return { ok: false, mensaje: "Este lote tiene unidades reservadas por pedidos pendientes. Espera a que se entreguen o cancelen." };
      }

      const conPedidos = await tx.pedidoItem.count({ where: { loteId: lote.id } });
      if (conPedidos === 0) {
        await tx.movimientoInventario.deleteMany({ where: { loteId: lote.id } });
        await tx.lote.delete({ where: { id: lote.id } });
      } else {
        await tx.lote.update({ where: { id: lote.id }, data: { activo: false, unidadesSelladas: 0, mlAbierto: 0 } });
        await tx.movimientoInventario.create({
          data: {
            loteId: lote.id,
            tipo: "AJUSTE",
            unidades: -lote.unidadesSelladas,
            ml: -lote.mlAbierto,
            motivo: "Lote eliminado desde el panel",
            usuarioId,
          },
        });
      }
      await tx.auditoria.create({
        data: {
          usuarioId,
          accion: "lote.eliminar",
          entidad: "lote",
          entidadId: lote.codigo,
          detalle: { productoId: lote.productoId, unidades: lote.unidadesSelladas, conPedidos: conPedidos > 0 },
        },
      });
      return { ok: true, mensaje: `Lote ${lote.codigo} eliminado.` };
    }, OPCIONES_TX);
  } catch (e) {
    console.error("eliminarLote falló", e);
    return { ok: false, mensaje: "No se pudo eliminar el lote. Inténtalo de nuevo." };
  }
}