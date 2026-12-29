import {
  CATEGORIA_LABEL,
  GENERO_LABEL,
  type PresentacionDTO,
  type ProductoCardDTO,
} from "./catalog-types";


export function textoInsignia(p: Pick<ProductoCardDTO, "categoria" | "etiqueta">): string {
  const cat = CATEGORIA_LABEL[p.categoria];
  return p.etiqueta ? `${cat} · ${p.etiqueta}` : cat;
}


export function textoMarcaGenero(p: Pick<ProductoCardDTO, "marca" | "genero">): string {
  return `${p.marca} · ${GENERO_LABEL[p.genero]}`;
}


export function etiquetaPresentacion(p: Pick<PresentacionDTO, "tipo" | "ml">): string {
  return p.tipo === "FRASCO" ? `${p.ml} ML sellado` : `Decant ${p.ml} ML`;
}

/** Presentación que se muestra primero: la primera con stock, o la primera. */
export function presentacionInicial(ps: PresentacionDTO[]): PresentacionDTO | undefined {
  return ps.find((p) => p.disponible) ?? ps[0];
}

/** Precio más bajo (prefiere las que tienen stock). */
export function precioDesde(ps: PresentacionDTO[]): number | null {
  const base = ps.some((p) => p.disponible) ? ps.filter((p) => p.disponible) : ps;
  return base.length ? Math.min(...base.map((p) => p.precio)) : null;
}


/** Presentación más barata (prefiere las que tienen stock). Es la que añade el botón del carrusel. */
export function presentacionDesde(ps: PresentacionDTO[]): PresentacionDTO | undefined {
  const base = ps.some((p) => p.disponible) ? ps.filter((p) => p.disponible) : ps;
  return base.reduce<PresentacionDTO | undefined>((min, p) => (!min || p.precio < min.precio ? p : min), undefined);
}