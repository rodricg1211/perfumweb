/** Datos del panel de inicio (solo Admin). Sin caché. */
import { db } from "@/lib/db";
import { inicioMesLima, nivelStock, type NivelStock } from "@/lib/dashboard";
import { frascosDisponibles } from "@/lib/stock";

/** Pedidos con pago verificado: cuentan como venta. */
const ESTADOS_VENTA = ["CONFIRMADO", "PREPARANDO", "ENTREGADO"] as const;

export interface ResumenAdmin {
  ventasMes: { total: number; pedidos: number };
  masVendidos: { nombre: string; unidades: number }[];
  stockBajo: { id: number; nombre: string; marca: string; frascos: number; nivel: Exclude<NivelStock, "ok"> }[];
}

export async function getResumenAdmin(ahora = new Date()): Promise<ResumenAdmin> {
  const hace30 = new Date(ahora.getTime() - 30 * 24 * 3_600_000);

  const [ventas, top, productos] = await Promise.all([
    db.pedido.aggregate({
      where: { estado: { in: [...ESTADOS_VENTA] }, creadoEn: { gte: inicioMesLima(ahora) } },
      _sum: { total: true },
      _count: { _all: true },
    }),
    db.pedidoItem.groupBy({
      by: ["nombreProducto"],
      where: { pedido: { estado: { in: [...ESTADOS_VENTA] }, creadoEn: { gte: hace30 } } },
      _sum: { cantidad: true },
      orderBy: { _sum: { cantidad: "desc" } },
      take: 5,
    }),
    db.producto.findMany({
      where: { activo: true },
      select: {
        id: true,
        nombre: true,
        marca: { select: { nombre: true } },
        lotes: {
          where: { activo: true },
          select: { mlPorFrasco: true, unidadesSelladas: true, unidadesReservadas: true, mlAbierto: true, mlReservado: true },
        },
      },
    }),
  ]);

  const stockBajo: ResumenAdmin["stockBajo"] = [];
  for (const p of productos) {
    const nivel = nivelStock(p.lotes);
    if (nivel === "ok") continue;
    stockBajo.push({ id: p.id, nombre: p.nombre, marca: p.marca.nombre, frascos: frascosDisponibles(p.lotes), nivel });
  }
  stockBajo.sort((a, b) => (a.nivel === b.nivel ? a.frascos - b.frascos : a.nivel === "agotado" ? -1 : 1));

  return {
    ventasMes: { total: Number(ventas._sum.total ?? 0), pedidos: ventas._count._all },
    masVendidos: top.map((t) => ({ nombre: t.nombreProducto, unidades: t._sum.cantidad ?? 0 })),
    stockBajo,
  };
}