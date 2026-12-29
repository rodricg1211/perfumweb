import { z } from "zod";
import { MAX_CANTIDAD, MAX_LINEAS } from "@/lib/cart";
import { AGENCIAS } from "@/lib/agencias";

export { AGENCIAS };

/**
 * Celular -> "51" + 9 dígitos, o null si no es válido.
 * Acepta: 948215630, 948 215 630, +51 948 215 630, 51948215630.
 */
export function normalizarTelefono(entrada: string): string | null {
  const d = entrada.replace(/\D/g, "");
  if (/^9\d{8}$/.test(d)) return `51${d}`;
  if (/^519\d{8}$/.test(d)) return d;
  return null;
}

const nombre = z.string().trim().min(2, "Ingresa tu nombre completo").max(120, "El nombre es muy largo");

const telefono = z
  .string()
  .refine((s) => normalizarTelefono(s) !== null, "Ingresa un celular peruano de 9 dígitos (ej. 948 215 630)")
  .transform((s) => normalizarTelefono(s) as string);

const nota = z.string().trim().max(300, "Máximo 300 caracteres").optional().default("");

const items = z
  .array(
    z.object({
      presentacionId: z.number().int().positive(),
      cantidad: z.number().int().min(1).max(MAX_CANTIDAD),
    }),
  )
  .min(1, "Tu carrito está vacío")
  .max(MAX_LINEAS, "Demasiados productos en el carrito");

const comun = { nombre, telefono, nota, items, sitio_web: z.string().optional() };

const local = z.object({
  ...comun,
  tipoEntrega: z.literal("ENTREGA_LOCAL_CAJAMARCA"),
  direccion: z.string().trim().min(5, "Ingresa tu dirección").max(200, "La dirección es muy larga"),
  referencia: z.string().trim().max(200, "Máximo 200 caracteres").optional().default(""),
});

const nacional = z.object({
  ...comun,
  tipoEntrega: z.literal("ENVIO_NACIONAL"),
  dni: z.string().trim().regex(/^\d{8}$/, "El DNI tiene 8 dígitos"),
  departamento: z.string().trim().min(2, "Ingresa el departamento").max(60),
  ciudad: z.string().trim().min(2, "Ingresa la ciudad o provincia").max(60),
  agencia: z.enum(AGENCIAS, { error: "Elige una agencia" }),
  direccion: z.string().trim().max(200, "Máximo 200 caracteres").optional().default(""),
});

export const PedidoSchema = z.discriminatedUnion("tipoEntrega", [local, nacional], {
  error: "Elige cómo quieres recibir tu pedido",
});

export type PedidoValido = z.output<typeof PedidoSchema>;

/** Valida y devuelve los datos limpios, o un mensaje por campo. */
export function validarPedido(
  entrada: unknown,
): { ok: true; datos: PedidoValido } | { ok: false; errores: Record<string, string> } {
  const r = PedidoSchema.safeParse(entrada);
  if (r.success) return { ok: true, datos: r.data };

  const errores: Record<string, string> = {};
  for (const issue of r.error.issues) {
    const campo = String(issue.path[0] ?? "formulario");
    if (!errores[campo]) errores[campo] = issue.message;
  }
  return { ok: false, errores };
}