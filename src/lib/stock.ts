/**
 * Disponibilidad de una presentación a partir del stock de los lotes.
 *
 *  - FRASCO sellado: hay stock si queda al menos 1 frasco sellado sin reservar
 *    en un lote del MISMO tamaño (ml) que la presentación.
 *  - DECANT: hay stock si el ml abierto libre + el ml de los frascos sellados
 *    libres (que se abrirían al vender) alcanza para el decant.
 *
 * Es solo para MOSTRAR "Agotado" en el catálogo. La reserva real se hace
 * dentro de una transacción al crear el pedido (fase 3).
 */

export interface LoteStock {
  mlPorFrasco: number;
  unidadesSelladas: number;
  unidadesReservadas: number;
  mlAbierto: number;
  mlReservado: number;
}

const libre = (total: number, reservado: number) => Math.max(0, total - reservado);

/**
 * Frascos sellados libres. Si se indica `ml`, solo cuenta los lotes de ESE tamaño
 * (un frasco de 100 ml no se vende con stock de un lote de 200 ml).
 */
export function frascosDisponibles(lotes: LoteStock[], ml?: number): number {
  return lotes
    .filter((l) => ml == null || l.mlPorFrasco === ml)
    .reduce((acc, l) => acc + libre(l.unidadesSelladas, l.unidadesReservadas), 0);
}

export function mlDisponibles(lotes: LoteStock[]): number {
  return lotes.reduce(
    (acc, l) =>
      acc +
      libre(l.mlAbierto, l.mlReservado) +
      libre(l.unidadesSelladas, l.unidadesReservadas) * l.mlPorFrasco,
    0,
  );
}

/** ¿Alcanza el stock para `cantidad` unidades de esta presentación? */
export function hayStockCantidad(
  tipo: "FRASCO" | "DECANT",
  ml: number,
  cantidad: number,
  lotes: LoteStock[],
): boolean {
  if (tipo === "FRASCO") return frascosDisponibles(lotes, ml) >= cantidad;
  return mlDisponibles(lotes) >= ml * cantidad;
}

export function hayStock(tipo: "FRASCO" | "DECANT", ml: number, lotes: LoteStock[]): boolean {
  return hayStockCantidad(tipo, ml, 1, lotes);
}

/** Máximo de unidades que se pueden pedir de una presentación con el stock actual. */
export function maxUnidades(tipo: "FRASCO" | "DECANT", ml: number, lotes: LoteStock[]): number {
  return tipo === "FRASCO" ? frascosDisponibles(lotes, ml) : Math.floor(mlDisponibles(lotes) / ml);
}