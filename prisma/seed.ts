/**
 * Seed de desarrollo — MAISON NOIR
 *
 * Carga los 6 perfumes del diseño, sus presentaciones, un lote por perfume,
 * la configuración de la tienda y (opcional) el usuario Admin.
 *
 * - IDEMPOTENTE: se puede correr varias veces. No pisa precios, stock ni
 *   configuración que ya se haya editado (usa upsert con `update: {}`).
 */
import {
  PrismaClient,
  Genero,
  CategoriaProducto,
  Momento,
  TipoNota,
  TipoPresentacion,
  Rol,
} from "@prisma/client";
import { hash } from "argon2";

const prisma = new PrismaClient();

// ------------------------------------------------------------
//  Datos
// ------------------------------------------------------------

const FAMILIAS = [
  { slug: "amaderada", nombre: "Amaderada" },
  { slug: "ambar-vainilla", nombre: "Ámbar / Vainilla" },
  { slug: "citrica", nombre: "Cítrica" },
  { slug: "especiada-cuero", nombre: "Especiada / Cuero" },
] as const;

type FamiliaSlug = (typeof FAMILIAS)[number]["slug"];

interface SeedPresentacion {
  tipo: TipoPresentacion;
  ml: number;
  nombre: string;
  sku: string;
  precio: number;
}

interface SeedProducto {
  slug: string;
  nombre: string;
  marca: string;
  familia: FamiliaSlug;
  genero: Genero;
  categoria: CategoriaProducto;
  etiqueta: string;
  acordes: string;
  momentos: Momento[];
  destacado?: boolean;
  rankingVentas?: number;
  descripcion?: string;
  rendimiento?: {
    proyeccion: number; // 1 a 5
    duracionMinHoras: number;
    duracionMaxHoras: number;
    temporada: string;
  };
  notas?: { tipo: TipoNota; nombre: string; descripcion: string }[];
  presentaciones: SeedPresentacion[];
  lote: { codigo: string; mlPorFrasco: number; unidadesSelladas: number; mlAbierto: number };
}

const frasco = (ml: number, sku: string, precio: number): SeedPresentacion => ({
  tipo: TipoPresentacion.FRASCO,
  ml,
  nombre: `${ml} ML`,
  sku,
  precio,
});

const decant = (ml: number, sku: string, precio: number): SeedPresentacion => ({
  tipo: TipoPresentacion.DECANT,
  ml,
  nombre: `Decant ${ml} ML`,
  sku,
  precio,
});

const PRODUCTOS: SeedProducto[] = [
  {
    slug: "oud-satin-mood-edp",
    nombre: "Oud Satin Mood EDP",
    marca: "Maison Francis Kurkdjian",
    familia: "ambar-vainilla",
    genero: Genero.UNISEX,
    categoria: CategoriaProducto.NICHO,
    etiqueta: "Best Seller",
    acordes: "Rosa de Damasco · Oud de Laos · Vainilla Ámbar",
    momentos: [Momento.NOCHE, Momento.EVENTOS],
    destacado: true,
    rankingVentas: 1,
    descripcion:
      "Un velo sedoso donde la rosa de Damasco y el benjuí envuelven la profundidad resinosa del oud de Laos, dejando una estela aterciopelada e inolvidable.",
    rendimiento: {
      proyeccion: 4, // "Alta · envolvente"
      duracionMinHoras: 10,
      duracionMaxHoras: 12,
      temporada: "Otoño · Invierno · Noche",
    },
    notas: [
      { tipo: TipoNota.SALIDA, nombre: "Acorde de Violeta", descripcion: "Violeta empolvada y geranio fresco de apertura." },
      { tipo: TipoNota.CORAZON, nombre: "Rosa de Damasco", descripcion: "Rosa turca y búlgara en textura aterciopelada." },
      { tipo: TipoNota.FONDO, nombre: "Oud & Vainilla", descripcion: "Oud de Laos, benjuí de Siam y vainilla ámbar." },
    ],
    presentaciones: [frasco(100, "OSM-100", 980), decant(10, "OSM-D10", 115), decant(5, "OSM-D5", 65)],
    lote: { codigo: "MFK-2604", mlPorFrasco: 100, unidadesSelladas: 4, mlAbierto: 60 },
  },
  {
    slug: "santal-33-edp",
    nombre: "Santal 33 EDP",
    marca: "Le Labo",
    familia: "amaderada",
    genero: Genero.UNISEX,
    categoria: CategoriaProducto.NICHO,
    etiqueta: "Original",
    acordes: "Sándalo Australiano · Cardamomo · Cuero Suave",
    momentos: [Momento.DIA, Momento.NOCHE],
    destacado: true,
    rankingVentas: 3,
    presentaciones: [frasco(100, "S33-100", 920), decant(10, "S33-D10", 105), decant(5, "S33-D5", 58)],
    lote: { codigo: "LL-2604", mlPorFrasco: 100, unidadesSelladas: 3, mlAbierto: 50 },
  },
  {
    slug: "ombre-leather-parfum",
    nombre: "Ombré Leather Parfum",
    marca: "Tom Ford",
    familia: "especiada-cuero",
    genero: Genero.HOMBRE, // el diseño dice "Hombre / Unisex"
    categoria: CategoriaProducto.DISENADOR,
    etiqueta: "Nuevo",
    acordes: "Cuero Negro · Hoja de Violeta · Cedro Blanco",
    momentos: [Momento.NOCHE, Momento.EVENTOS],
    presentaciones: [frasco(100, "OLP-100", 690), decant(10, "OLP-D10", 85), decant(5, "OLP-D5", 48)],
    lote: { codigo: "TF-2604", mlPorFrasco: 100, unidadesSelladas: 3, mlAbierto: 40 },
  },
  {
    slug: "xj-1861-naxos",
    nombre: "XJ 1861 Naxos",
    marca: "Xerjoff",
    familia: "ambar-vainilla",
    genero: Genero.UNISEX,
    categoria: CategoriaProducto.NICHO,
    etiqueta: "Best Seller",
    acordes: "Bergamota Siciliana · Miel Blanca · Hoja de Tabaco",
    momentos: [Momento.DIA, Momento.NOCHE],
    destacado: true,
    rankingVentas: 2,
    presentaciones: [frasco(100, "XJN-100", 890), decant(10, "XJN-D10", 100), decant(5, "XJN-D5", 55)],
    lote: { codigo: "XJ-2604", mlPorFrasco: 100, unidadesSelladas: 3, mlAbierto: 50 },
  },
  {
    slug: "khamrah-qahwa-edp",
    nombre: "Khamrah Qahwa EDP",
    marca: "Lattafa",
    familia: "ambar-vainilla",
    genero: Genero.UNISEX, // el diseño dice "Hombre / Unisex"
    categoria: CategoriaProducto.ARABE,
    etiqueta: "Original",
    acordes: "Café Tostado · Cardamomo · Vainilla Benjuí",
    momentos: [Momento.NOCHE],
    presentaciones: [frasco(100, "KQ-100", 210), decant(10, "KQ-D10", 40), decant(5, "KQ-D5", 25)],
    lote: { codigo: "LT-2604", mlPorFrasco: 100, unidadesSelladas: 6, mlAbierto: 80 },
  },
  {
    slug: "delina-exclusif",
    nombre: "Delina Exclusif",
    marca: "Parfums de Marly",
    familia: "amaderada",
    genero: Genero.MUJER,
    categoria: CategoriaProducto.NICHO,
    etiqueta: "Exclusivo",
    acordes: "Rosa Turca · Lichi · Incienso y Madera de Oud",
    momentos: [Momento.DIA, Momento.EVENTOS],
    presentaciones: [frasco(75, "DEX-75", 1050), decant(10, "DEX-D10", 125), decant(5, "DEX-D5", 70)],
    lote: { codigo: "PDM-2604", mlPorFrasco: 75, unidadesSelladas: 2, mlAbierto: 30 },
  },
];

// Valores de contacto tomados del diseño. Cambia `yape_*` por los reales.
const CONFIGURACION: Record<string, string> = {
  tienda_nombre: "MAISON NOIR",
  whatsapp_numero: "51976412890",
  email_contacto: "hola@maisonnoir.pe",
  punto_entrega: "Jr. Dos de Mayo 418, Cajamarca",
  yape_numero: "CAMBIAR",
  yape_titular: "CAMBIAR",
  horas_expiracion_pedido: "24",
  costo_envio_local_cajamarca: "0.00",
};

// ------------------------------------------------------------
//  Helpers
// ------------------------------------------------------------

const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

// ------------------------------------------------------------
//  Seed
// ------------------------------------------------------------

async function main() {
  // Familias olfativas
  const familiaId = new Map<string, number>();
  for (const f of FAMILIAS) {
    const row = await prisma.familiaOlfativa.upsert({
      where: { slug: f.slug },
      update: {},
      create: f,
    });
    familiaId.set(f.slug, row.id);
  }

  // Productos
  for (const p of PRODUCTOS) {
    const marca = await prisma.marca.upsert({
      where: { slug: slugify(p.marca) },
      update: {},
      create: { nombre: p.marca, slug: slugify(p.marca) },
    });

    const producto = await prisma.producto.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        slug: p.slug,
        nombre: p.nombre,
        marcaId: marca.id,
        familiaId: familiaId.get(p.familia)!,
        genero: p.genero,
        categoria: p.categoria,
        etiqueta: p.etiqueta,
        acordes: p.acordes,
        descripcion: p.descripcion,
        destacado: p.destacado ?? false,
        rankingVentas: p.rankingVentas,
        proyeccion: p.rendimiento?.proyeccion,
        duracionMinHoras: p.rendimiento?.duracionMinHoras,
        duracionMaxHoras: p.rendimiento?.duracionMaxHoras,
        temporada: p.rendimiento?.temporada,
      },
    });

    await prisma.productoMomento.createMany({
      data: p.momentos.map((momento) => ({ productoId: producto.id, momento })),
      skipDuplicates: true,
    });

    // Pirámide olfativa: solo si el producto aún no tiene notas
    if (p.notas && (await prisma.productoNota.count({ where: { productoId: producto.id } })) === 0) {
      await prisma.productoNota.createMany({
        data: p.notas.map((n, i) => ({ ...n, productoId: producto.id, orden: i })),
      });
    }

    for (const pres of p.presentaciones) {
      await prisma.presentacion.upsert({
        where: { sku: pres.sku },
        update: {},
        create: { ...pres, productoId: producto.id },
      });
    }

    await prisma.lote.upsert({
      where: { codigo: p.lote.codigo },
      update: {},
      create: { ...p.lote, productoId: producto.id },
    });
  }

  // Configuración de la tienda
  for (const [clave, valor] of Object.entries(CONFIGURACION)) {
    await prisma.configuracion.upsert({ where: { clave }, update: {}, create: { clave, valor } });
  }

  // Admin inicial: solo si defines las dos variables en .env
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (email && password) {
    if (password.length < 12) {
      throw new Error("SEED_ADMIN_PASSWORD debe tener al menos 12 caracteres.");
    }
    await prisma.usuario.upsert({
      where: { email },
      update: {},
      create: { nombre: "Administrador", email, passwordHash: await hash(password), rol: Rol.ADMIN },
    });
    console.log(`✔ Admin listo: ${email}`);
  } else {
    console.log("• Sin SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD: no se creó ningún usuario.");
  }

  const [productos, presentaciones, lotes] = await Promise.all([
    prisma.producto.count(),
    prisma.presentacion.count(),
    prisma.lote.count(),
  ]);
  console.log(`✔ Seed completo: ${productos} productos, ${presentaciones} presentaciones, ${lotes} lotes.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
