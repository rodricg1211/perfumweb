/**
 * El carrito guarda solo { presentacionId, cantidad }: los precios y nombres
 * se piden al servidor, así nadie puede alterar un precio desde el navegador.
 */

export const MAX_CANTIDAD = 10; // por presentación
export const MAX_LINEAS = 20; // presentaciones distintas

export interface LineaCarrito {
  presentacionId: number;
  cantidad: number;
}

const limitar = (n: number) => Math.min(MAX_CANTIDAD, Math.max(1, Math.trunc(n)));

export function agregar(items: LineaCarrito[], presentacionId: number, cantidad = 1): LineaCarrito[] {
  const existe = items.find((i) => i.presentacionId === presentacionId);
  if (existe) {
    return items.map((i) =>
      i.presentacionId === presentacionId ? { ...i, cantidad: limitar(i.cantidad + cantidad) } : i,
    );
  }
  if (items.length >= MAX_LINEAS) return items;
  return [...items, { presentacionId, cantidad: limitar(cantidad) }];
}

export function cambiarCantidad(items: LineaCarrito[], presentacionId: number, cantidad: number): LineaCarrito[] {
  return items.map((i) => (i.presentacionId === presentacionId ? { ...i, cantidad: limitar(cantidad) } : i));
}

export function quitar(items: LineaCarrito[], presentacionId: number): LineaCarrito[] {
  return items.filter((i) => i.presentacionId !== presentacionId);
}

export function totalUnidades(items: LineaCarrito[]): number {
  return items.reduce((acc, i) => acc + i.cantidad, 0);
}

/**
 * Limpia cualquier cosa que venga del navegador (localStorage, formularios).
 * Descarta lo inválido, une repetidos y respeta los máximos.
 */
export function normalizar(entrada: unknown): LineaCarrito[] {
  if (!Array.isArray(entrada)) return [];
  const mapa = new Map<number, number>();

  for (const raw of entrada) {
    if (typeof raw !== "object" || raw === null) continue;
    const { presentacionId, cantidad } = raw as Record<string, unknown>;
    if (typeof presentacionId !== "number" || !Number.isInteger(presentacionId) || presentacionId <= 0) continue;
    if (typeof cantidad !== "number" || !Number.isFinite(cantidad)) continue;
    mapa.set(presentacionId, limitar((mapa.get(presentacionId) ?? 0) + Math.max(1, cantidad)));
  }

  return [...mapa.entries()].slice(0, MAX_LINEAS).map(([presentacionId, cantidad]) => ({ presentacionId, cantidad }));
}