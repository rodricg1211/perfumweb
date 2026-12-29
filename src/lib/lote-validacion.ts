/** Validación de los formularios de lotes: agregar, ajustar unidades (lógica pura, sin base de datos). */
import { z } from "zod";

const vacio = (v: unknown) => v == null || (typeof v === "string" && v.trim() === "");
const aNumero = (v: unknown) => (typeof v === "string" ? (v.trim() === "" ? NaN : Number(v.replace(",", "."))) : v);

const entero = (min: number, max: number, msg: string) =>
  z.preprocess(aNumero, z.number({ error: msg }).int(msg).min(min, msg).max(max, msg));

const decimalOpc = (max: number, msg: string) =>
  z.preprocess(
    (v) => (vacio(v) ? null : aNumero(v)),
    z.number({ error: msg }).min(0, msg).max(max, msg).nullable(),
  );

const CODIGO = /^[A-Z0-9][A-Z0-9._-]{2,39}$/;

export const LoteSchema = z.object({
  productoId: entero(1, 2_000_000_000, "Perfume no válido"),
  /** Vacío = se genera solo (ej. LAT-2612-100). */
  codigo: z
    .string()
    .trim()
    .toUpperCase()
    .refine((c) => c === "" || CODIGO.test(c), "Código de 3 a 40 caracteres: letras, números, punto, guion (ej. MFK-2612)")
    .optional()
    .default(""),
  cantidad: entero(1, 1000, "Cantidad de frascos entre 1 y 1000"),
  mlPorFrasco: entero(5, 1000, "ml por frasco entre 5 y 1000"),
  /** Solo se usa (y es obligatorio) si el tamaño todavía no tiene presentación. */
  precio: decimalOpc(100000, "Precio no válido"),
  costoPorFrasco: decimalOpc(100000, "Costo no válido"),
});

export type LoteValido = z.output<typeof LoteSchema>;

export const AjusteSchema = z.object({
  loteId: entero(1, 2_000_000_000, "Lote no válido"),
  unidades: entero(0, 100000, "Unidades entre 0 y 100000"),
  motivo: z.string().trim().min(3, "Explica el motivo (mín. 3 letras)").max(200, "Máximo 200 caracteres"),
});

export type AjusteValido = z.output<typeof AjusteSchema>;

type Resultado<T> = { ok: true; datos: T } | { ok: false; errores: Record<string, string> };

function validar<S extends z.ZodType>(esquema: S, entrada: unknown): Resultado<z.output<S>> {
  const r = esquema.safeParse(entrada);
  if (r.success) return { ok: true, datos: r.data };
  const errores: Record<string, string> = {};
  for (const issue of r.error.issues) {
    const campo = issue.path.length ? issue.path.join(".") : "formulario";
    if (!errores[campo]) errores[campo] = issue.message;
  }
  return { ok: false, errores };
}

export const validarLote = (entrada: unknown) => validar(LoteSchema, entrada);
export const validarAjuste = (entrada: unknown) => validar(AjusteSchema, entrada);