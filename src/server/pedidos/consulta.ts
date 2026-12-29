/**
 * Datos de un pedido para la pantalla pública "Pedido registrado".
 * Sin caché. El acceso se protege con el código (6 caracteres al azar) y se
 * enmascara el teléfono para no exponer datos si alguien comparte el enlace.
 */
import { db } from "@/lib/db";

export interface PedidoPublicoDTO {
  codigo: string;
  estado: string;
  vencido: boolean; // PENDIENTE pero ya pasó el plazo
  clienteNombre: string;
  telefonoEnmascarado: string;
  tipoEntrega: "RECOJO_CAJAMARCA" | "ENTREGA_LOCAL_CAJAMARCA" | "ENVIO_NACIONAL";
  direccion: string | null;
  referencia: string | null;
  ciudad: string | null;
  departamento: string | null;
  agencia: string | null;
  items: { nombre: string; presentacion: string; cantidad: number; precioUnitario: number; subtotal: number }[];
  subtotal: number;
  costoEnvio: number;
  total: number;
  expiraEn: string; // ISO
  pago: { yapeNumero: string; yapeTitular: string; whatsapp: string };
}

/** 51948215630 -> "+51 948 ••• 630" */
export function enmascararTelefono(t: string): string {
  const m = /^51(\d{3})(\d{3})(\d{3})$/.exec(t);
  return m ? `+51 ${m[1]} ••• ${m[3]}` : "••••••";
}

export async function getPedidoPorCodigo(codigo: string): Promise<PedidoPublicoDTO | null> {
  const p = await db.pedido.findUnique({
    where: { codigo },
    select: {
      codigo: true,
      estado: true,
      clienteNombre: true,
      clienteTelefono: true,
      tipoEntrega: true,
      direccion: true,
      referencia: true,
      ciudad: true,
      departamento: true,
      agencia: true,
      subtotal: true,
      costoEnvio: true,
      total: true,
      expiraEn: true,
      items: {
        orderBy: { id: "asc" },
        select: { sku: true, nombreProducto: true, nombrePresentacion: true, cantidad: true, precioUnitario: true, subtotal: true },
      },
    },
  });
  if (!p) return null;

  const config = await db.configuracion.findMany({
    where: { clave: { in: ["yape_numero", "yape_titular", "whatsapp_numero"] } },
  });
  const c = Object.fromEntries(config.map((x) => [x.clave, x.valor]));

  // Si el pedido se repartió entre varios lotes, se muestra como una sola línea
  const lineas = new Map<string, PedidoPublicoDTO["items"][number]>();
  for (const it of p.items) {
    const prev = lineas.get(it.sku);
    if (prev) {
      prev.cantidad += it.cantidad;
      prev.subtotal = Math.round((prev.subtotal + Number(it.subtotal)) * 100) / 100;
    } else {
      lineas.set(it.sku, {
        nombre: it.nombreProducto,
        presentacion: it.nombrePresentacion,
        cantidad: it.cantidad,
        precioUnitario: Number(it.precioUnitario),
        subtotal: Number(it.subtotal),
      });
    }
  }

  return {
    codigo: p.codigo,
    estado: p.estado,
    vencido: p.estado === "PENDIENTE" && p.expiraEn.getTime() < Date.now(),
    clienteNombre: p.clienteNombre,
    telefonoEnmascarado: enmascararTelefono(p.clienteTelefono),
    tipoEntrega: p.tipoEntrega,
    direccion: p.direccion,
    referencia: p.referencia,
    ciudad: p.ciudad,
    departamento: p.departamento,
    agencia: p.agencia,
    items: [...lineas.values()],
    subtotal: Number(p.subtotal),
    costoEnvio: Number(p.costoEnvio),
    total: Number(p.total),
    expiraEn: p.expiraEn.toISOString(),
    pago: { yapeNumero: c.yape_numero ?? "", yapeTitular: c.yape_titular ?? "", whatsapp: c.whatsapp_numero ?? "" },
  };
}