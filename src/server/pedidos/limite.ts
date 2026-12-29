/**
 * Límite simple de pedidos por IP (en memoria del servidor).
 * Suficiente para frenar abusos básicos con un solo servidor; con varios
 * servidores o serverless, mover a Redis o a Cloudflare (WAF / Turnstile).
 */
const VENTANA_MS = 10 * 60 * 1000;
const MAX_PEDIDOS = 5;

const intentos = new Map<string, number[]>();

export function permitirPedido(ip: string, ahora = Date.now()): boolean {
  const recientes = (intentos.get(ip) ?? []).filter((t) => ahora - t < VENTANA_MS);
  if (recientes.length >= MAX_PEDIDOS) {
    intentos.set(ip, recientes);
    return false;
  }
  recientes.push(ahora);
  intentos.set(ip, recientes);

  // Limpieza para que el mapa no crezca sin fin
  if (intentos.size > 5000) {
    for (const [k, v] of intentos) if (v.every((t) => ahora - t >= VENTANA_MS)) intentos.delete(k);
  }
  return true;
}