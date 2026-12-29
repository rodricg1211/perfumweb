/**
 * Consultas del catálogo público (solo servidor).
 *
 * Cada función usa `"use cache"` (Cache Components de Next):
 *  - el resultado se guarda y se sirve rápido sin tocar MySQL en cada visita;
 *  - se renueva solo cada pocos minutos (`cacheLife`);
 *  - cuando el panel admin cambie productos o stock, llamará a
 *    revalidateTag("catalogo") para refrescarlo al instante (fase 5-6).
 *
 * Devuelven objetos planos (DTO): sin Decimal ni tipos de Prisma, para poder
 * pasarlos a componentes de cliente.
 */
import { cacheLife, cacheTag } from "next/cache";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { FAMILIA_SIN_CLASIFICAR } from "@/lib/familia";
import { hayStock, maxUnidades } from "@/lib/stock";
import type { FiltrosCatalogo } from "@/lib/catalog-filters";
import type {
  CategoriaKey,
  FamiliaDTO,
  GeneroKey,
  MomentoKey,
  NotaDTO,
  PresentacionDTO,
  ProductoCardDTO,
  ProductoDetalleDTO,
  TiendaDTO,
  TipoNotaKey,
} from "@/lib/catalog-types";

// ------------------------------------------------------------
//  Includes y mapeo fila -> DTO
// ------------------------------------------------------------

const includeCard = {
  marca: true,
  presentaciones: { where: { activa: true } },
  imagenes: { orderBy: [{ principal: "desc" as const }, { orden: "asc" as const }], take: 1 },
  lotes: { where: { activo: true } },
} satisfies Prisma.ProductoInclude;

const includeDetalle = {
  marca: true,
  familia: true,
  presentaciones: { where: { activa: true } },
  imagenes: { orderBy: [{ principal: "desc" as const }, { orden: "asc" as const }] },
  lotes: { where: { activo: true }, orderBy: { fechaIngreso: "asc" as const } },
  momentos: true,
  notas: { orderBy: { orden: "asc" as const } },
} satisfies Prisma.ProductoInclude;

type FilaCard = Prisma.ProductoGetPayload<{ include: typeof includeCard }>;
type FilaDetalle = Prisma.ProductoGetPayload<{ include: typeof includeDetalle }>;

function mapPresentaciones(fila: FilaCard | FilaDetalle): PresentacionDTO[] {
  return fila.presentaciones
    .map((p) => ({
      id: p.id,
      tipo: p.tipo,
      ml: p.ml,
      nombre: p.nombre,
      precio: Number(p.precio),
      disponible: hayStock(p.tipo, p.ml, fila.lotes),
      stock: maxUnidades(p.tipo, p.ml, fila.lotes),
    }))
    // Frasco sellado primero; luego decants de mayor a menor
    .sort((a, b) => (a.tipo === b.tipo ? b.ml - a.ml : a.tipo === "FRASCO" ? -1 : 1));
}

function mapCard(fila: FilaCard): ProductoCardDTO {
  const img = fila.imagenes[0];
  return {
    id: fila.id,
    slug: fila.slug,
    nombre: fila.nombre,
    marca: fila.marca.nombre,
    genero: fila.genero as GeneroKey,
    categoria: fila.categoria as CategoriaKey,
    etiqueta: fila.etiqueta,
    acordes: fila.acordes,
    imagen: img ? { url: img.url, alt: img.alt } : null,
    rankingVentas: fila.rankingVentas,
    presentaciones: mapPresentaciones(fila),
  };
}

function mapDetalle(fila: FilaDetalle): ProductoDetalleDTO {
  const tieneRendimiento =
    fila.proyeccion != null || fila.duracionMaxHoras != null || fila.temporada != null;

  return {
    ...mapCard({ ...fila, imagenes: fila.imagenes.slice(0, 1) }),
    descripcion: fila.descripcion,
    familia: { nombre: fila.familia.nombre, slug: fila.familia.slug },
    loteCodigo: fila.lotes[0]?.codigo ?? null,
    imagenes: fila.imagenes.map((i) => ({ url: i.url, alt: i.alt })),
    momentos: fila.momentos.map((m) => m.momento as MomentoKey),
    notas: fila.notas.map(
      (n): NotaDTO => ({ tipo: n.tipo as TipoNotaKey, nombre: n.nombre, descripcion: n.descripcion }),
    ),
    rendimiento: tieneRendimiento
      ? {
          proyeccion: fila.proyeccion,
          duracionMinHoras: fila.duracionMinHoras,
          duracionMaxHoras: fila.duracionMaxHoras,
          temporada: fila.temporada,
        }
      : null,
  };
}

// ------------------------------------------------------------
//  Consultas
// ------------------------------------------------------------

/** "Los más vendidos" del inicio. */
export async function getDestacados(): Promise<ProductoCardDTO[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalogo");

  const filas = await db.producto.findMany({
    where: { activo: true, destacado: true },
    include: includeCard,
    orderBy: { rankingVentas: "asc" },
    take: 6,
  });
  return filas.map(mapCard);
}

/** Listado del catálogo con filtros. */
export async function getCatalogo(filtros: FiltrosCatalogo): Promise<ProductoCardDTO[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalogo");

  const where: Prisma.ProductoWhereInput = { activo: true };

  // Hombre y Mujer también muestran los perfumes unisex
  if (filtros.genero === "HOMBRE") where.genero = { in: ["HOMBRE", "UNISEX"] };
  else if (filtros.genero === "MUJER") where.genero = { in: ["MUJER", "UNISEX"] };
  else if (filtros.genero === "UNISEX") where.genero = "UNISEX";

  if (filtros.familia) where.familia = { slug: filtros.familia };
  if (filtros.momento) where.momentos = { some: { momento: filtros.momento } };

  if (filtros.q) {
    where.OR = [
      { nombre: { contains: filtros.q } },
      { acordes: { contains: filtros.q } },
      { marca: { nombre: { contains: filtros.q } } },
    ];
  }

  const filas = await db.producto.findMany({
    where,
    include: includeCard,
    orderBy: [{ destacado: "desc" }, { nombre: "asc" }],
    take: 60,
  });
  return filas.map(mapCard);
}

/** Detalle de un perfume por slug (null si no existe o está inactivo). */
export async function getProductoBySlug(slug: string): Promise<ProductoDetalleDTO | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalogo", `producto:${slug}`);

  const fila = await db.producto.findFirst({
    where: { slug, activo: true },
    include: includeDetalle,
  });
  return fila ? mapDetalle(fila) : null;
}

/** Familias olfativas para los filtros. */
export async function getFamilias(): Promise<FamiliaDTO[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalogo");

  const filas = await db.familiaOlfativa.findMany({
    where: { slug: { not: FAMILIA_SIN_CLASIFICAR.slug } },
    orderBy: { nombre: "asc" },
  });
  return filas.map((f) => ({ slug: f.slug, nombre: f.nombre }));
}

/** Datos de contacto de la tienda (tabla `configuracion`). */
export async function getTienda(): Promise<TiendaDTO> {
  "use cache";
  cacheLife("hours");
  cacheTag("configuracion");

  const filas = await db.configuracion.findMany({
    where: { clave: { in: ["tienda_nombre", "whatsapp_numero", "email_contacto", "punto_entrega"] } },
  });
  const c = Object.fromEntries(filas.map((f) => [f.clave, f.valor]));

  return {
    nombre: c.tienda_nombre ?? "MAISON NOIR",
    whatsapp: c.whatsapp_numero ?? "",
    email: c.email_contacto ?? "",
    puntoEntrega: c.punto_entrega ?? "",
  };
}