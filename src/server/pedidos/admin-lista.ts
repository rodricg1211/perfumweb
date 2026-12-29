/** Lista de pedidos para el panel (sin caché: el personal siempre ve datos al día). */
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { POR_PAGINA, type FiltrosPedidos } from "@/lib/pedidos-filtros";

export interface FilaPedido {
  codigo: string;
  estado: string;
  vencido: boolean;
  clienteNombre: string;
  clienteTelefono: string;
  tipoEntrega: "RECOJO_CAJAMARCA" | "ENTREGA_LOCAL_CAJAMARCA" | "ENVIO_NACIONAL";
  total: number;
  creadoEn: string; // ISO
}

export interface ListaPedidos {
  filas: FilaPedido[];
  total: number;
  paginas: number;
}

function dondeDeTab(tab: FiltrosPedidos["tab"], ahora: Date): Prisma.PedidoWhereInput {
  switch (tab) {
    case "esperando":
      return { estado: "PENDIENTE", expiraEn: { gt: ahora } };
    case "verificar":
      return { estado: "PAGO_ENVIADO" };
    case "confirmados":
      return { estado: "CONFIRMADO" };
    case "preparando":
      return { estado: "PREPARANDO" };
    case "entregados":
      return { estado: "ENTREGADO" };
    case "cerrados":
      // Incluye los PENDIENTE cuyo plazo ya pasó (aunque el sistema aún no los haya marcado EXPIRADO)
      return { OR: [{ estado: { in: ["EXPIRADO", "CANCELADO"] } }, { estado: "PENDIENTE", expiraEn: { lte: ahora } }] };
    default:
      return {};
  }
}

export async function listarPedidos(f: FiltrosPedidos): Promise<ListaPedidos> {
  const ahora = new Date();
  const condiciones: Prisma.PedidoWhereInput[] = [dondeDeTab(f.tab, ahora)];

  if (f.q) {
    const digitos = f.q.replace(/\D/g, "");
    condiciones.push({
      OR: [
        { codigo: { contains: f.q } },
        { clienteNombre: { contains: f.q } },
        ...(digitos.length >= 3 ? [{ clienteTelefono: { contains: digitos } }] : []),
      ],
    });
  }
  const where: Prisma.PedidoWhereInput = { AND: condiciones };

  const [total, filas] = await Promise.all([
    db.pedido.count({ where }),
    db.pedido.findMany({
      where,
      orderBy: { creadoEn: "desc" },
      skip: (f.pagina - 1) * POR_PAGINA,
      take: POR_PAGINA,
      select: {
        codigo: true,
        estado: true,
        expiraEn: true,
        clienteNombre: true,
        clienteTelefono: true,
        tipoEntrega: true,
        total: true,
        creadoEn: true,
      },
    }),
  ]);

  return {
    total,
    paginas: Math.max(1, Math.ceil(total / POR_PAGINA)),
    filas: filas.map((p) => ({
      codigo: p.codigo,
      estado: p.estado,
      vencido: p.estado === "PENDIENTE" && p.expiraEn.getTime() <= ahora.getTime(),
      clienteNombre: p.clienteNombre,
      clienteTelefono: p.clienteTelefono,
      tipoEntrega: p.tipoEntrega,
      total: Number(p.total),
      creadoEn: p.creadoEn.toISOString(),
    })),
  };
}