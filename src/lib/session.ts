/**
 * Sesión del personal: un token firmado (JWT, HS256) guardado en una cookie.
 * El token solo dice QUIÉN es (uid) y su rol; en cada petición protegida se
 * vuelve a consultar la base de datos para confirmar que el usuario sigue activo.
 *
 * Este archivo no usa Next ni Prisma, así que se puede probar solo.
 */
import { SignJWT, jwtVerify } from "jose";

export type RolSesion = "ADMIN" | "VENDEDOR";

export interface DatosSesion {
  uid: number;
  rol: RolSesion;
}

export const DURACION_SESION_SEG = 8 * 60 * 60; // 8 horas

// En producción (https) usamos el prefijo __Host-: el navegador la acepta solo si es Secure y de este dominio
export const NOMBRE_COOKIE = process.env.NODE_ENV === "production" ? "__Host-mn_sesion" : "mn_sesion";

export const opcionesCookie = {
  httpOnly: true, // JavaScript del navegador no puede leerla (protege contra XSS)
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const, // protege contra CSRF desde otros sitios
  path: "/",
  maxAge: DURACION_SESION_SEG,
};

function clave(): Uint8Array {
  const secreto = process.env.AUTH_SECRET;
  if (!secreto || secreto.length < 32) {
    throw new Error("Falta AUTH_SECRET en .env (mínimo 32 caracteres). Genera uno con: node -e \"console.log(require('crypto').randomBytes(48).toString('base64url'))\"");
  }
  return new TextEncoder().encode(secreto);
}

export async function crearToken(datos: DatosSesion): Promise<string> {
  return new SignJWT({ rol: datos.rol })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(datos.uid))
    .setIssuedAt()
    .setExpirationTime(`${DURACION_SESION_SEG}s`)
    .sign(clave());
}

/** Devuelve los datos si el token es válido y no venció; si no, null (nunca lanza por un token malo). */
export async function leerToken(token: string | undefined | null): Promise<DatosSesion | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, clave(), { algorithms: ["HS256"] });
    const uid = Number(payload.sub);
    const rol = payload.rol;
    if (!Number.isInteger(uid) || uid <= 0) return null;
    if (rol !== "ADMIN" && rol !== "VENDEDOR") return null;
    return { uid, rol };
  } catch {
    return null;
  }
}