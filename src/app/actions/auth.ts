"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { NOMBRE_COOKIE, crearToken, opcionesCookie } from "@/lib/session";
import { claveLimite, limpiarFallos, loginBloqueado, registrarFallo } from "@/server/auth/limite-login";
import { normalizarEmail, verificarCredenciales } from "@/server/auth/credenciales";

export type RespuestaLogin = { ok: false; mensaje: string };

const MENSAJE_GENERICO = "Correo o contraseña incorrectos.";

async function auditar(accion: string, usuarioId: number | null, ip: string, detalle?: Record<string, string>) {
  try {
    await db.auditoria.create({
      data: { usuarioId, accion, entidad: "usuario", entidadId: usuarioId ? String(usuarioId) : null, ip: ip.slice(0, 45), detalle },
    });
  } catch (e) {
    console.error("No se pudo guardar la auditoría", e); // nunca debe impedir el login
  }
}

export async function iniciarSesionAction(entrada: unknown): Promise<RespuestaLogin> {
  const { email, password } = (entrada ?? {}) as { email?: unknown; password?: unknown };
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    return { ok: false, mensaje: "Ingresa tu correo y tu contraseña." };
  }
  // Tope de tamaño: evita que alguien mande textos enormes para castigar al servidor
  if (email.length > 160 || password.length > 200) return { ok: false, mensaje: MENSAJE_GENERICO };

  const h = await headers();

  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "desconocida";
  const emailNorm = normalizarEmail(email);
  const clave = claveLimite(ip, emailNorm);

  if (await loginBloqueado(clave)) {
    return { ok: false, mensaje: "Demasiados intentos. Espera 15 minutos e inténtalo de nuevo." };
  }

  const r = await verificarCredenciales(emailNorm, password);
  if (!r.ok) {
    await registrarFallo(clave);
    await auditar("auth.login_fallido", null, ip, { email: emailNorm.slice(0, 160) });
    return { ok: false, mensaje: MENSAJE_GENERICO };
  }

  await limpiarFallos(clave);
  const token = await crearToken({ uid: r.usuario.id, rol: r.usuario.rol });
  (await cookies()).set(NOMBRE_COOKIE, token, opcionesCookie);
  await auditar("auth.login", r.usuario.id, ip);

  redirect("/admin");
}

export async function cerrarSesionAction(): Promise<void> {
  (await cookies()).delete(NOMBRE_COOKIE);
  redirect("/login");
}