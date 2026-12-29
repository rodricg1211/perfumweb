/** Cálculos del panel de inicio (lógica pura, sin base de datos). */
import { frascosDisponibles, mlDisponibles, type LoteStock } from "./stock";

/** Lima no tiene horario de verano: siempre UTC-5. */
const OFFSET_LIMA_HORAS = 5;

/** Primer instante del mes (en hora de Lima) al que pertenece `ahora`, como fecha UTC. */
export function inicioMesLima(ahora: Date): Date {
  const lima = new Date(ahora.getTime() - OFFSET_LIMA_HORAS * 3_600_000);
  return new Date(Date.UTC(lima.getUTCFullYear(), lima.getUTCMonth(), 1, OFFSET_LIMA_HORAS));
}

export type NivelStock = "agotado" | "bajo" | "ok";

/** Pocos frascos sellados libres = hay que reponer pronto. */
export const UMBRAL_STOCK_BAJO = 2;

export function nivelStock(lotes: LoteStock[]): NivelStock {
  if (mlDisponibles(lotes) <= 0) return "agotado";
  if (frascosDisponibles(lotes) <= UMBRAL_STOCK_BAJO) return "bajo";
  return "ok";
}