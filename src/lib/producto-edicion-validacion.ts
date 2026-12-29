/** Validación del formulario "Editar perfume" (lógica pura, sin base de datos). */
import { z } from "zod";
import { CATEGORIAS, GENEROS, MOMENTOS } from "./producto-validacion";

const vacio = (v: unknown) => v == null || (typeof v === "string" && v.trim() === "");
const aNumero = (v: unknown) => (typeof v === "string" ? Number(v.replace(",", ".")) : v);

const idEntero = (msg: string) =>
  z.preprocess((v) => (vacio(v) ? NaN : aNumero(v)), z.number({ error: msg }).int(msg).min(1, msg).max(2_000_000_000, msg));

const idOpc = z.preprocess(
  (v) => (vacio(v) ? null : aNumero(v)),
  z.number({ error: "Marca no válida" }).int("Marca no válida").min(1, "Marca no válida").max(2_000_000_000, "Marca no válida").nullable(),
);

const precioReq = z.preprocess(
  (v) => (vacio(v) ? NaN : aNumero(v)),
  z.number({ error: "Precio no válido" }).min(0.01, "Precio no válido").max(100000, "Precio no válido"),
);

const precioOpc = z.preprocess(
  (v) => (vacio(v) ? null : aNumero(v)),
  z.number({ error: "Precio no válido" }).min(0.01, "Precio no válido").max(100000, "Precio no válido").nullable(),
);

const texto = (max: number) => z.string().trim().max(max, `Máximo ${max} caracteres`).optional().default("");

export const EdicionSchema = z
  .object({
    productoId: idEntero("Perfume no válido"),
    nombre: z.string().trim().min(2, "Escribe el nombre del perfume").max(160, "Máximo 160 caracteres"),
    marcaId: idOpc,
    marcaNueva: texto(120),
    genero: z.enum(GENEROS, { error: "Elige el género" }),
    categoria: z.enum(CATEGORIAS, { error: "Elige la categoría" }),
    etiqueta: texto(40),
    acordes: texto(200),
    descripcion: texto(2000),
    momentos: z.array(z.enum(MOMENTOS)).max(3).optional().default([]),
    destacado: z.boolean({ error: "Valor no válido" }),
    /** Frascos que ya existen: nuevo precio y si se siguen vendiendo. */
    frascos: z
      .array(z.object({ presentacionId: idEntero("Presentación no válida"), precio: precioReq, activa: z.boolean() }))
      .max(20)
      .optional()
      .default([]),
    vendeDecant: z.boolean({ error: "Valor no válido" }),
    decant10Precio: precioOpc,
    decant5Precio: precioOpc,
  })
  .superRefine((d, ctx) => {
    if (d.marcaId == null && d.marcaNueva.length < 2) {
      ctx.addIssue({ code: "custom", path: ["marca"], message: "Elige una marca o escribe una nueva" });
    }
    if (d.vendeDecant && d.decant10Precio == null && d.decant5Precio == null) {
      ctx.addIssue({ code: "custom", path: ["decant"], message: "Indica el precio de al menos un decant (10 ml o 5 ml)" });
    }
    const ids = d.frascos.map((f) => f.presentacionId);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({ code: "custom", path: ["frascos"], message: "Presentaciones repetidas" });
    }
    const hayAlgo = d.frascos.some((f) => f.activa) || d.vendeDecant;
    if (!hayAlgo) {
      ctx.addIssue({ code: "custom", path: ["presentaciones"], message: "Deja al menos una presentación a la venta" });
    }
  });

export type EdicionValida = z.output<typeof EdicionSchema>;

export function validarEdicion(
  entrada: unknown,
): { ok: true; datos: EdicionValida } | { ok: false; errores: Record<string, string> } {
  const r = EdicionSchema.safeParse(entrada);
  if (r.success) return { ok: true, datos: r.data };
  const errores: Record<string, string> = {};
  for (const issue of r.error.issues) {
    const campo = issue.path.length ? issue.path.join(".") : "formulario";
    if (!errores[campo]) errores[campo] = issue.message;
  }
  return { ok: false, errores };
}