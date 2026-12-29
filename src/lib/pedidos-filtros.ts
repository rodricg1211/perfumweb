/**
 * Filtros de la lista de pedidos del panel (viven en la URL: ?estado=verificar&q=MN-ABC&pagina=2).
 * Lógica pura: sin base de datos, para poder probarla sola.
 */
export const POR_PAGINA = 20;

export const TABS = [
  { clave: "todos", texto: "Todos" },
  { clave: "esperando", texto: "Esperando pago" },
  { clave: "verificar", texto: "Por verificar" },
  { clave: "confirmados", texto: "Confirmados" },
  { clave: "preparando", texto: "Preparando" },
  { clave: "entregados", texto: "Entregados" },
  { clave: "cerrados", texto: "Vencidos / cancelados" },
] as const;

export type TabClave = (typeof TABS)[number]["clave"];

export interface FiltrosPedidos {
  tab: TabClave;
  q: string;
  pagina: number;
}

const unico = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parseFiltrosPedidos(sp: Record<string, string | string[] | undefined>): FiltrosPedidos {
  const tabRaw = unico(sp.estado);
  const tab = TABS.find((t) => t.clave === tabRaw)?.clave ?? "todos";
  const q = (unico(sp.q) ?? "").trim().slice(0, 60);
  const p = Number.parseInt(unico(sp.pagina) ?? "1", 10);
  const pagina = Number.isFinite(p) && p >= 1 && p <= 10_000 ? p : 1;
  return { tab, q, pagina };
}

/** Arma el enlace conservando los filtros: hrefPedidos({tab:"verificar"}, {pagina:2}) */
export function hrefPedidos(actual: FiltrosPedidos, cambios: Partial<FiltrosPedidos>): string {
  const f = { ...actual, ...cambios };
  const qs = new URLSearchParams();
  if (f.tab !== "todos") qs.set("estado", f.tab);
  if (f.q) qs.set("q", f.q);
  if (f.pagina > 1) qs.set("pagina", String(f.pagina));
  const s = qs.toString();
  return s ? `/admin/pedidos?${s}` : "/admin/pedidos";
}