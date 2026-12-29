import { connection } from "next/server";
import { leerImagen } from "@/server/imagenes";

/** Sirve las fotos de producto subidas desde el panel. Son públicas (salen en la tienda). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; archivo: string }> }) {
  await connection();
  const { id, archivo } = await params;
  const noEncontrado = new Response("No encontrado", { status: 404 });
  if (!/^\d{1,9}$/.test(id)) return noEncontrado;

  const datos = await leerImagen(Number(id), archivo);
  if (!datos) return noEncontrado;

  return new Response(new Uint8Array(datos), {
    headers: {
      "Content-Type": "image/webp",
      // El nombre del archivo es único (UUID): se puede guardar en caché para siempre
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}