/**
 * Reserva de stock (lógica pura, sin base de datos).
 *
 * Reglas:
 *  - Frasco sellado: se reserva 1 unidad sellada por frasco (unidadesReservadas).
 *  - Decant: se reserva ml del stock ABIERTO (mlReservado). Si no alcanza, se
 *    abre un frasco sellado libre (pasa de selladas a abierto) y luego se reserva.
 *  - Se consume en orden FIFO (lote más antiguo primero).
 *  - Todo o nada: si algo no alcanza, no se reserva nada.
 *
 * Nota: un frasco abierto para un decant NO se vuelve a sellar si el pedido
 * expira; sus ml quedan disponibles para otros decants.
 */

export interface LoteStockDB {
  id: number;
  productoId: number;
  mlPorFrasco: number;
  unidadesSelladas: number;
  unidadesReservadas: number;
  mlAbierto: number;
  mlReservado: number;
}

export interface SolicitudItem {
  presentacionId: number;
  productoId: number;
  tipo: "FRASCO" | "DECANT";
  ml: number;
  cantidad: number;
}

export interface Asignacion {
  presentacionId: number;
  loteId: number;
  cantidad: number; // unidades (frascos o decants) tomadas de este lote
  unidades: number; // frascos sellados reservados
  ml: number; // ml reservados del stock abierto
  aperturas: number; // frascos abiertos para completar el decant
}

export type ResultadoReserva =
  | { ok: true; asignaciones: Asignacion[]; lotes: LoteStockDB[] }
  | { ok: false; agotados: number[] }; // ids de presentación sin stock suficiente

const libre = (total: number, reservado: number) => Math.max(0, total - reservado);

export function planificarReserva(lotesOriginales: LoteStockDB[], solicitudes: SolicitudItem[]): ResultadoReserva {
  const lotes = lotesOriginales.map((l) => ({ ...l })); // copia: no se toca el original
  const asignaciones: Asignacion[] = [];
  const agotados: number[] = [];

  for (const s of solicitudes) {
    let faltan = s.cantidad;

    for (const lote of lotes) {
      if (faltan <= 0) break;
      if (lote.productoId !== s.productoId) continue;

      if (s.tipo === "FRASCO") {
        if (lote.mlPorFrasco !== s.ml) continue; // solo lotes del mismo tamaño de frasco
        const tomar = Math.min(faltan, libre(lote.unidadesSelladas, lote.unidadesReservadas));
        if (tomar <= 0) continue;
        lote.unidadesReservadas += tomar;
        asignaciones.push({ presentacionId: s.presentacionId, loteId: lote.id, cantidad: tomar, unidades: tomar, ml: 0, aperturas: 0 });
        faltan -= tomar;
      } else {
        const abiertoLibre = libre(lote.mlAbierto, lote.mlReservado);
        const sellados = libre(lote.unidadesSelladas, lote.unidadesReservadas);
        const maxDecants = Math.floor((abiertoLibre + sellados * lote.mlPorFrasco) / s.ml);
        const tomar = Math.min(faltan, maxDecants);
        if (tomar <= 0) continue;

        const mlTomar = tomar * s.ml;
        const faltaAbrir = Math.max(0, mlTomar - abiertoLibre);
        const aperturas = Math.ceil(faltaAbrir / lote.mlPorFrasco);

        lote.unidadesSelladas -= aperturas;
        lote.mlAbierto += aperturas * lote.mlPorFrasco;
        lote.mlReservado += mlTomar;
        asignaciones.push({ presentacionId: s.presentacionId, loteId: lote.id, cantidad: tomar, unidades: 0, ml: mlTomar, aperturas });
        faltan -= tomar;
      }
    }

    if (faltan > 0) agotados.push(s.presentacionId);
  }

  if (agotados.length > 0) return { ok: false, agotados: [...new Set(agotados)] };
  return { ok: true, asignaciones, lotes };
}

/** Cambios que hay que guardar en cada lote (final - original). */
export interface CambioLote {
  loteId: number;
  unidadesSelladas: number;
  unidadesReservadas: number;
  mlAbierto: number;
  mlReservado: number;
}

export function cambiosPorLote(originales: LoteStockDB[], finales: LoteStockDB[]): CambioLote[] {
  const porId = new Map(originales.map((l) => [l.id, l]));
  const cambios: CambioLote[] = [];

  for (const f of finales) {
    const o = porId.get(f.id);
    if (!o) continue;
    const c: CambioLote = {
      loteId: f.id,
      unidadesSelladas: f.unidadesSelladas - o.unidadesSelladas,
      unidadesReservadas: f.unidadesReservadas - o.unidadesReservadas,
      mlAbierto: f.mlAbierto - o.mlAbierto,
      mlReservado: f.mlReservado - o.mlReservado,
    };
    if (c.unidadesSelladas || c.unidadesReservadas || c.mlAbierto || c.mlReservado) cambios.push(c);
  }
  return cambios;
}

/** Cuánto stock reservado hay que devolver al cancelar/expirar una línea de pedido. */
export function liberacionDeItem(item: { tipo: "FRASCO" | "DECANT"; ml: number; cantidad: number }) {
  return item.tipo === "FRASCO"
    ? { unidades: item.cantidad, ml: 0 }
    : { unidades: 0, ml: item.ml * item.cantidad };
}