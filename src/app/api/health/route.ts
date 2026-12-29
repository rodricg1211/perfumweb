import { connection, NextResponse } from "next/server";
import { db } from "@/lib/db";

// Para comprobar que la app y la base de datos están conectadas,
// y más adelante para UptimeRobot.
// Con Cache Components, `connection()` obliga a ejecutarlo en cada petición
// (si no, el resultado podría quedar guardado desde el build).
export async function GET() {
  await connection();
  try {
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true, db: "up" });
  } catch {
    // No exponemos detalles del error al exterior
    return NextResponse.json({ ok: false, db: "down" }, { status: 503 });
  }
}
