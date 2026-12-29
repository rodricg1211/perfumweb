/**
 * Comprueba correo + contraseña de un trabajador.
 *  - Contraseñas con argon2 (el hash viene de la base de datos).
 *  - Si el correo no existe, igual se hace una verificación falsa: así no se
 *    puede adivinar qué correos existen midiendo cuánto tarda la respuesta.
 *  - El mensaje de error es siempre el mismo (no dice si falló el correo o la clave).
 */
import { hash, verify } from "argon2";
import { db } from "@/lib/db";
import type { RolSesion } from "@/lib/session";

let hashFalso: Promise<string> | null = null;
const obtenerHashFalso = () => (hashFalso ??= hash("contraseña-falsa-para-igualar-tiempos"));

export type ResultadoCredenciales =
  | { ok: true; usuario: { id: number; nombre: string; rol: RolSesion } }
  | { ok: false };

export const normalizarEmail = (e: string) => e.trim().toLowerCase();

export async function verificarCredenciales(emailEntrada: string, password: string): Promise<ResultadoCredenciales> {
  const email = normalizarEmail(emailEntrada);

  const usuario = await db.usuario.findUnique({
    where: { email },
    select: { id: true, nombre: true, rol: true, activo: true, passwordHash: true },
  });

  let valida = false;
  try {
    valida = await verify(usuario?.passwordHash ?? (await obtenerHashFalso()), password);
  } catch {
    valida = false; // hash corrupto o en otro formato
  }

  if (!usuario || !usuario.activo || !valida) return { ok: false };

  await db.usuario.update({ where: { id: usuario.id }, data: { ultimoLogin: new Date() } });
  return { ok: true, usuario: { id: usuario.id, nombre: usuario.nombre, rol: usuario.rol } };
}