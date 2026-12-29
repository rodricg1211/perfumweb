/** Detalle completo de un pedido para el panel (con datos del cliente completos). */
import { db } from "@/lib/db";

export interface DetallePedido {
  codigo: string;
  estado: string;
  vencido: boolean;
  clienteNombre: string;
  clienteTelefono: string;
  clienteDni: string | null;
  tipoEntrega: "RECOJO_CAJAMARCA" | "ENTREGA_LOCAL_CAJAMARCA" | "ENVIO_NACIONAL";
  direccion: string | null;
  referencia: string | null;
  ciudad: string | null;
  departamento: string | null;
  agencia: string | null;
  notaCliente: string | null;
  motivoCancelacion: string | null;
  subtotal: number;
  costoEnvio: number;
  total: number;
  expiraEn: string;
  creadoEn: string;
  confirmadoEn: string | null;
  confirmadoPor: string | null;
  entregadoEn: string | null;
  items: { id: number; nombre: string; presentacion: string; sku: string; lote: string | null; cantidad: number; precioUnitario: number; subtotal: number }[];
  pagos: {
    id: number;
    metodo: string;
    estado: string;
    monto: number;
    numeroOperacion: string | null;
    notas: string | null;
    verificadoPor: string | null;
    verificadoEn: string | null;
  }[];
  eventos: { id: number; estadoAnterior: string | null; estadoNuevo: string; usuario: string | null; nota: string | null; creadoEn: string }[];
}

export async function getDetallePedido(codigo: string): Promise<DetallePedido | null> {
  const p = await db.pedido.findUnique({
    where: { codigo },
    include: {
      confirmadoPor: { select: { nombre: true } },
      items: { orderBy: { id: "asc" }, include: { lote: { select: { codigo: true } } } },
      pagos: { orderBy: { id: "asc" }, include: { verificadoPor: { select: { nombre: true } } } },
      eventos: { orderBy: { id: "asc" }, include: { usuario: { select: { nombre: true } } } },
    },
  });
  if (!p) return null;

  return {
    codigo: p.codigo,
    estado: p.estado,
    vencido: p.estado === "PENDIENTE" && p.expiraEn.getTime() <= Date.now(),
    clienteNombre: p.clienteNombre,
    clienteTelefono: p.clienteTelefono,
    clienteDni: p.clienteDni,
    tipoEntrega: p.tipoEntrega,
    direccion: p.direccion,
    referencia: p.referencia,
    ciudad: p.ciudad,
    departamento: p.departamento,
    agencia: p.agencia,
    notaCliente: p.notaCliente,
    motivoCancelacion: p.motivoCancelacion,
    subtotal: Number(p.subtotal),
    costoEnvio: Number(p.costoEnvio),
    total: Number(p.total),
    expiraEn: p.expiraEn.toISOString(),
    creadoEn: p.creadoEn.toISOString(),
    confirmadoEn: p.confirmadoEn?.toISOString() ?? null,
    confirmadoPor: p.confirmadoPor?.nombre ?? null,
    entregadoEn: p.entregadoEn?.toISOString() ?? null,
    items: p.items.map((i) => ({
      id: i.id,
      nombre: i.nombreProducto,
      presentacion: i.nombrePresentacion,
      sku: i.sku,
      lote: i.lote?.codigo ?? null,
      cantidad: i.cantidad,
      precioUnitario: Number(i.precioUnitario),
      subtotal: Number(i.subtotal),
    })),
    pagos: p.pagos.map((g) => ({
      id: g.id,
      metodo: g.metodo,
      estado: g.estado,
      monto: Number(g.monto),
      numeroOperacion: g.numeroOperacion,
      notas: g.notas,
      verificadoPor: g.verificadoPor?.nombre ?? null,
      verificadoEn: g.verificadoEn?.toISOString() ?? null,
    })),
    eventos: p.eventos.map((e) => ({
      id: e.id,
      estadoAnterior: e.estadoAnterior,
      estadoNuevo: e.estadoNuevo,
      usuario: e.usuario?.nombre ?? null,
      nota: e.nota,
      creadoEn: e.creadoEn.toISOString(),
    })),
  };
}