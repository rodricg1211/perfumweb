/** Validación del formulario "Nuevo perfume" y helpers (lógica pura, sin base de datos). */
import { z } from "zod";

export const GENEROS = ["HOMBRE", "MUJER", "UNISEX"] as const;
export const CATEGORIAS = ["NICHO", "DISENADOR", "ARABE"] as const;
export const MOMENTOS = ["DIA", "NOCHE", "EVENTOS"] as const;

/** "Maison Francis Kurkdjian Oud" -> "maison-francis-kurkdjian-oud" (sin tildes ni símbolos). */
export function slugify(texto: string): string {
  const s = texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 150)
    .replace(/-+$/g, "");
  return s || "perfume";
}

const vacio = (v: unknown) => v == null || (typeof v === "string" && v.trim() === "");
const aNumero = (v: unknown) => (typeof v === "string" ? Number(v.replace(",", ".")) : v);

const entero = (min: number, max: number, msg: string) =>
  z.preprocess((v) => (vacio(v) ? NaN : aNumero(v)), z.number({ error: msg }).int(msg).min(min, msg).max(max, msg));

const enteroOpc = (min: number, max: number, msg: string) =>
  z.preprocess((v) => (vacio(v) ? null : aNumero(v)), z.number({ error: msg }).int(msg).min(min, msg).max(max, msg).nullable());

const precioOpc = z.preprocess(
  (v) => (vacio(v) ? null : aNumero(v)),
  z.number({ error: "Precio no válido" }).min(0.01, "Precio no válido").max(100000, "Precio no válido").nullable(),
);

const texto = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`).optional().default("");
const unidades = z.preprocess(
  (v) => (vacio(v) ? 0 : aNumero(v)),
  z.number({ error: "Unidades entre 0 y 1000" }).int("Unidades entre 0 y 1000").min(0, "Unidades entre 0 y 1000").max(1000, "Unidades entre 0 y 1000"),
);

const precioReq = z.preprocess(
  (v) => (vacio(v) ? NaN : aNumero(v)),
  z.number({ error: "Precio no válido" }).min(0.01, "Precio no válido").max(100000, "Precio no válido"),
);

const FrascoExtraSchema = z.object({
  ml: entero(30, 1000, "ml entre 30 y 1000"),
  precio: precioReq,
  unidades,
});
export const ProductoSchema = z
  .object({
    nombre: z.string().trim().min(2, "Escribe el nombre del perfume").max(160, "Máximo 160 caracteres"),
    marcaId: enteroOpc(1, 2_000_000_000, "Marca no válida"),
    marcaNueva: texto(120),
    genero: z.enum(GENEROS, { error: "Elige el género" }),
    categoria: z.enum(CATEGORIAS, { error: "Elige la categoría" }),
    etiqueta: texto(40),
    acordes: texto(200),
    descripcion: texto(2000),
    momentos: z.array(z.enum(MOMENTOS)).max(3).optional().default([]),
    frascoMl: enteroOpc(30, 500, "ml del frasco entre 30 y 500"),
    frascoPrecio: precioOpc,
    frascoUnidades: unidades,
    /** Otros tamaños de frasco (p. ej. 200 ml) con sus unidades y precio. */
    extras: z.array(FrascoExtraSchema).max(5, "Máximo 5 tamaños adicionales").optional().default([]),
    decant10Precio: precioOpc,
    decant5Precio: precioOpc,
  })
  .superRefine((d, ctx) => {
    if (d.marcaId == null && d.marcaNueva.length < 2) {
      ctx.addIssue({ code: "custom", path: ["marca"], message: "Elige una marca o escribe una nueva" });
    }
    if ((d.frascoMl == null) !== (d.frascoPrecio == null)) {
      ctx.addIssue({ code: "custom", path: ["frascoPrecio"], message: "Para el frasco indica los ml y el precio" });
    }
        if (d.frascoMl == null && d.frascoUnidades > 0) {
      ctx.addIssue({ code: "custom", path: ["frascoMl"], message: "Indica los ml del frasco para ingresar unidades" });
    }
    const vistos = new Set<number>();
    if (d.frascoMl != null) vistos.add(d.frascoMl);
    d.extras.forEach((x, i) => {
      if (vistos.has(x.ml)) {
        ctx.addIssue({ code: "custom", path: ["extras", i, "ml"], message: "Ese tamaño ya está en la lista" });
      }
      vistos.add(x.ml);
    });
    if (d.frascoPrecio == null && d.extras.length === 0 && d.decant10Precio == null && d.decant5Precio == null) {
      ctx.addIssue({ code: "custom", path: ["presentaciones"], message: "Ofrece al menos una presentación con su precio" });
    }
  }
  );

export type ProductoValido = z.output<typeof ProductoSchema>;

export function validarProducto(
  entrada: unknown,
): { ok: true; datos: ProductoValido } | { ok: false; errores: Record<string, string> } {
  const r = ProductoSchema.safeParse(entrada);
  if (r.success) return { ok: true, datos: r.data };
  const errores: Record<string, string> = {};
  for (const issue of r.error.issues) {
      const campo = issue.path.length ? issue.path.join(".") : "formulario";
    if (!errores[campo]) errores[campo] = issue.message;
  }
  return { ok: false, errores };
}

export interface PresentacionNueva {
  tipo: "FRASCO" | "DECANT";
  ml: number;
  nombre: string; // "100 ML", "Decant 10 ML"
  sufijoSku: string; // "100ML", "D10", "D5"
  precio: number;
}

export interface FrascoInicial {
  ml: number;
  precio: number;
  unidades: number;
}

type DatosPresentaciones = Pick<
  ProductoValido,
  "frascoMl" | "frascoPrecio" | "frascoUnidades" | "extras" | "decant10Precio" | "decant5Precio"
>;

/** Todos los tamaños de frasco del formulario (el principal + los extra), con sus unidades iniciales. */
export function armarFrascos(d: DatosPresentaciones): FrascoInicial[] {
  const lista: FrascoInicial[] = [];
  if (d.frascoMl != null && d.frascoPrecio != null) {
    lista.push({ ml: d.frascoMl, precio: d.frascoPrecio, unidades: d.frascoUnidades });
  }
  for (const x of d.extras) lista.push({ ml: x.ml, precio: x.precio, unidades: x.unidades });
  return lista;
}

/** Convierte los campos del formulario en las presentaciones que se crean. */
export function armarPresentaciones(d: DatosPresentaciones): PresentacionNueva[] {
  const lista: PresentacionNueva[] = armarFrascos(d).map((f) => ({
    tipo: "FRASCO",
    ml: f.ml,
    nombre: `${f.ml} ML`,
    sufijoSku: `${f.ml}ML`,
    precio: f.precio,
  }));
  if (d.decant10Precio != null) lista.push({ tipo: "DECANT", ml: 10, nombre: "Decant 10 ML", sufijoSku: "D10", precio: d.decant10Precio });
  if (d.decant5Precio != null) lista.push({ tipo: "DECANT", ml: 5, nombre: "Decant 5 ML", sufijoSku: "D5", precio: d.decant5Precio });
  return lista;
}

/** Siglas de la marca para el código de lote: "Maison Francis Kurkdjian"  */
export function siglasMarca(marca: string): string {
  const palabras = marca
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter(Boolean);
  if (palabras.length === 0) return "MN";
  const s = palabras.length === 1 ? palabras[0].slice(0, 3) : palabras.map((p) => p[0]).join("").slice(0, 4);
  return s.length >= 2 ? s : `${s}X`;
}

/** Código de lote automático: MFK-2612-100 (marca, año+mes en hora de Lima, ml). */
export function codigoLoteAuto(marca: string, ml: number, fecha: Date = new Date()): string {
  const partes = new Intl.DateTimeFormat("en-US", { timeZone: "America/Lima", year: "2-digit", month: "2-digit" }).formatToParts(fecha);
  const yy = partes.find((p) => p.type === "year")?.value ?? "00";
  const mm = partes.find((p) => p.type === "month")?.value ?? "00";
  return `${siglasMarca(marca)}-${yy}${mm}-${ml}`;
}