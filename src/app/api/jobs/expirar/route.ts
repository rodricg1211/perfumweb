import { connection, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { liberarPedidosExpirados } from "@/server/pedidos/expirar";

/**
 * Libera el stock de pedidos vencidos. Llámalo cada 5-10 minutos con un cron:
 *   curl -H "Authorization: Bearer TU_CRON_SECRET" https://tu-dominio/api/jobs/expirar
 * Requiere CRON_SECRET en .env (si no existe, la ruta responde 503).
 */
export async function GET(request: Request) {
  await connection();

  const secreto = process.env.CRON_SECRET;
  if (!secreto) return NextResponse.json({ ok: false, error: "CRON_SECRET no configurado" }, { status: 503 });
  if (request.headers.get("authorization") !== `Bearer ${secreto}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  try {
    const liberados = await liberarPedidosExpirados();
    if (liberados > 0) revalidateTag("catalogo", { expire: 0 });
    return NextResponse.json({ ok: true, liberados });
  } catch (e) {
    console.error("Error al expirar pedidos", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}