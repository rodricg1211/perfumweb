/**
 * Freno a los intentos de contraseña (fuerza bruta),
 * (en la nube cada petición puede caer en un servidor distinto, así que la memoria no sirve).
 * Se cuenta por IP + correo: 5 fallos en 15 minutos bloquean ese par hasta que pasen los 15 minutos.
 * La clave es un hash: en esta tabla no se guarda el correo ni la IP en claro.
 */
import { createHash } from "node:crypto";
import { db } from "@/lib/db";

export const VENTANA_MS = 15 * 60 * 1000;
export const MAX_FALLOS = 5;
const RETENCION_MS = 24 * 60 * 60 * 1000;

export const claveLimite = (ip: string, email: string): string =>
  createHash("sha256").update(`${ip}|${email}`).digest("hex");

/** Desde cuándo cuentan los fallos. */
export const inicioVentana = (ahora: number): Date => new Date(ahora - VENTANA_MS);

export async function loginBloqueado(clave: string, ahora = Date.now()): Promise<boolean> {
  const fallos = await db.intentoLogin.count({ where: { clave, creadoEn: { gte: inicioVentana(ahora) } } });
  return fallos >= MAX_FALLOS;
}

export async function registrarFallo(clave: string, ahora = Date.now()): Promise<void> {
  await db.intentoLogin.create({ data: { clave } });
  // Limpieza ocasional para que la tabla no crezca sin fin
  if (Math.random() < 0.05) {
    await db.intentoLogin.deleteMany({ where: { creadoEn: { lt: new Date(ahora - RETENCION_MS) } } });
  }
}

export async function limpiarFallos(clave: string): Promise<void> {
  await db.intentoLogin.deleteMany({ where: { clave } });
}