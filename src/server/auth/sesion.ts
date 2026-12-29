/**
 * Quién es el trabajador actual. SIEMPRE usa esto para proteger páginas y acciones del panel:
 * no basta con ocultar un botón, el servidor debe comprobar la sesión en cada petición.
 */
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { NOMBRE_COOKIE, leerToken, type RolSesion } from "@/lib/session";

export interface UsuarioActual {
  id: number;
  nombre: string;
  email: string;
  rol: RolSesion;
}

/** Lee la cookie, valida la firma y confirma en la base de datos que el usuario sigue activo. */
export const getUsuarioActual = cache(async (): Promise<UsuarioActual | null> => {
  const token = (await cookies()).get(NOMBRE_COOKIE)?.value;
  const datos = await leerToken(token);
  if (!datos) return null;

  const u = await db.usuario.findUnique({
    where: { id: datos.uid },
    select: { id: true, nombre: true, email: true, rol: true, activo: true },
  });
  if (!u || !u.activo) return null; // si desactivas a alguien, pierde el acceso al instante
  return { id: u.id, nombre: u.nombre, email: u.email, rol: u.rol };
});

/** Para páginas y acciones del panel: sin sesión válida, manda a /login. */
export async function requerirStaff(): Promise<UsuarioActual> {
  const u = await getUsuarioActual();
  if (!u) redirect("/login");
  return u;
}

/** Para lo que solo debe hacer el Admin (productos, inventario, usuarios). */
export async function requerirAdmin(): Promise<UsuarioActual> {
  const u = await requerirStaff();
  if (u.rol !== "ADMIN") redirect("/admin");
  return u;
}