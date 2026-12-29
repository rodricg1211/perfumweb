/** Validación de lo que escribe el personal al verificar o cancelar un pedido */
import { z } from "zod";

const OperacionSchema = z.object({
  numeroOperacion: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9-]{4,40}$/, "Ingresa el n.º de operación de Yape (4 a 40 letras o números, sin espacios)"),
});

const CancelacionSchema = z.object({
  motivo: z.string().trim().min(3, "Escribe el motivo de la cancelación").max(200, "Máximo 200 caracteres"),
});

export type ValidacionTexto<K extends string> = ({ ok: true } & Record<K, string>) | { ok: false; mensaje: string };

export function validarOperacion(entrada: unknown): ValidacionTexto<"numeroOperacion"> {
  const r = OperacionSchema.safeParse(entrada);
  return r.success ? { ok: true, numeroOperacion: r.data.numeroOperacion } : { ok: false, mensaje: r.error.issues[0]?.message ?? "Dato inválido" };
}

export function validarMotivo(entrada: unknown): ValidacionTexto<"motivo"> {
  const r = CancelacionSchema.safeParse(entrada);
  return r.success ? { ok: true, motivo: r.data.motivo } : { ok: false, mensaje: r.error.issues[0]?.message ?? "Dato inválido" };
}