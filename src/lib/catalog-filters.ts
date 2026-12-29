import type { GeneroKey, MomentoKey } from "./catalog-types";

/**
 * Filtros del catálogo en la URL:
 *   /catalogo?genero=hombre&familia=ambar-vainilla&momento=noche&q=oud
 * Todo lo que llega de la URL se valida antes de tocar la base de datos.
 */

export interface FiltrosCatalogo {
  genero?: GeneroKey;
  familia?: string; 
  momento?: MomentoKey;
  q?: string;
}

type SearchParams = Record<string, string | string[] | undefined>;

const GENERO_URL: Record<string, GeneroKey> = { hombre: "HOMBRE", mujer: "MUJER", unisex: "UNISEX" };
const MOMENTO_URL: Record<string, MomentoKey> = { dia: "DIA", noche: "NOCHE", eventos: "EVENTOS" };

export const GENERO_A_URL: Record<GeneroKey, string> = { HOMBRE: "hombre", MUJER: "mujer", UNISEX: "unisex" };
export const MOMENTO_A_URL: Record<MomentoKey, string> = { DIA: "dia", NOCHE: "noche", EVENTOS: "eventos" };

const primero = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parseFiltros(sp: SearchParams): FiltrosCatalogo {
  const genero = GENERO_URL[primero(sp.genero)?.toLowerCase() ?? ""];
  const momento = MOMENTO_URL[primero(sp.momento)?.toLowerCase() ?? ""];

  const familiaRaw = primero(sp.familia)?.toLowerCase() ?? "";
  const familia = /^[a-z0-9-]{1,60}$/.test(familiaRaw) ? familiaRaw : undefined;

  const q = (primero(sp.q) ?? "").replace(/\s+/g, " ").trim().slice(0, 60) || undefined;

  return { genero, familia, momento, q };
}

/** Construye /catalogo?... a partir de los filtros (omite los vacíos). */
export function hrefCatalogo(f: FiltrosCatalogo): string {
  const params = new URLSearchParams();
  if (f.genero) params.set("genero", GENERO_A_URL[f.genero]);
  if (f.familia) params.set("familia", f.familia);
  if (f.momento) params.set("momento", MOMENTO_A_URL[f.momento]);
  if (f.q) params.set("q", f.q);
  const qs = params.toString();
  return qs ? `/catalogo?${qs}` : "/catalogo";
}

export const GENEROS: GeneroKey[] = ["HOMBRE", "MUJER", "UNISEX"];
export const MOMENTOS: MomentoKey[] = ["DIA", "NOCHE", "EVENTOS"];
