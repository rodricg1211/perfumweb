/**
 * Tipos "planos" del catálogo. Son seguros para viajar de servidor a cliente
 * (sin Decimal, sin fechas, sin enums de Prisma en el bundle del navegador).
 */

export type GeneroKey = "HOMBRE" | "MUJER" | "UNISEX";
export type CategoriaKey = "NICHO" | "DISENADOR" | "ARABE";
export type MomentoKey = "DIA" | "NOCHE" | "EVENTOS";
export type TipoNotaKey = "SALIDA" | "CORAZON" | "FONDO";
export type TipoPresentacionKey = "FRASCO" | "DECANT";

export const GENERO_LABEL: Record<GeneroKey, string> = {
  HOMBRE: "Hombre",
  MUJER: "Mujer",
  UNISEX: "Unisex",
};

export const CATEGORIA_LABEL: Record<CategoriaKey, string> = {
  NICHO: "Nicho",
  DISENADOR: "Diseñador",
  ARABE: "Árabe",
};

export const MOMENTO_LABEL: Record<MomentoKey, string> = {
  DIA: "Día",
  NOCHE: "Noche",
  EVENTOS: "Eventos",
};

export const NOTA_LABEL: Record<TipoNotaKey, string> = {
  SALIDA: "Salida",
  CORAZON: "Corazón",
  FONDO: "Fondo",
};

export interface PresentacionDTO {
  id: number;
  tipo: TipoPresentacionKey;
  ml: number;
  nombre: string; 
  precio: number; // Soles
  disponible: boolean;
  stock: number; // unidades que se pueden pedir hoy
}

export interface ProductoCardDTO {
  id: number;
  slug: string;
  nombre: string;
  marca: string;
  genero: GeneroKey;
  categoria: CategoriaKey;
  etiqueta: string | null;
  acordes: string | null;
  imagen: { url: string; alt: string } | null;
  rankingVentas: number | null;
  presentaciones: PresentacionDTO[];
}

export interface NotaDTO {
  tipo: TipoNotaKey;
  nombre: string;
  descripcion: string | null;
}

export interface ProductoDetalleDTO extends ProductoCardDTO {
  descripcion: string | null;
  familia: { nombre: string; slug: string };
  loteCodigo: string | null;
  imagenes: { url: string; alt: string }[];
  momentos: MomentoKey[];
  notas: NotaDTO[];
  rendimiento: {
    proyeccion: number | null; // 1 a 5
    duracionMinHoras: number | null;
    duracionMaxHoras: number | null;
    temporada: string | null;
  } | null;
}

export interface FamiliaDTO {
  slug: string;
  nombre: string;
}

export interface TiendaDTO {
  nombre: string;
  whatsapp: string; // solo dígitos, con código de país: 51976412890
  email: string;
  puntoEntrega: string;
}
