/**
 * Formatea montos en Soles peruanos: S/ 980.00, S/ 1,050.00
 * Acepta number o string (los Decimal de Prisma se serializan como string).
 */
export function formatSoles(value: number | string): string {
  const n = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(n)) return "S/ —";
  return `S/ ${n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
