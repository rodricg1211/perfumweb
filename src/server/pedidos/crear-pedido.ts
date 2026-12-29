/**
 * Crea un pedido de forma segura:
 *  1) todo ocurre en UNA transacción (o se guarda todo, o nada);
 *  2) los precios salen de la base de datos, nunca del navegador;
 *  3) los lotes se bloquean con SELECT ... FOR UPDATE, así dos clientes
 *     no pueden comprar el último frasco al mismo tiempo.
 */
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { MAX_CANTIDAD } from "@/lib/cart";
import { generarCodigo } from "./codigo";
import { liberarPedidosExpirados } from "./expirar";
import {
  cambiosPorLote,
  planificarReserva,
  type LoteStockDB,
  type SolicitudItem,
} from "./reserva";
import type { PedidoValido } from "./validacion";

export type ResultadoCrearPedido =
  | { ok: true; codigo: string }
  | { ok: false; motivo: "AGOTADO" | "NO_DISPONIBLE" | "ERROR"; mensaje: string };

interface FilaLote {
  id: number;
  productoId: number;
  mlPorFrasco: number;
  unidadesSelladas: number;
  unidadesReservadas: number;
  mlAbierto: number;
  mlReservado: number;
  fechaIngreso: Date;
}

// Dinero en céntimos (enteros) para no arrastrar errores de decimales
const aCentimos = (n: unknown) => {
  const v = Math.round(Number(n) * 100);
  return Number.isFinite(v) ? v : 0;
};
const aMonto = (c: number) => (c / 100).toFixed(2);

export async function crearPedido(datos: PedidoValido): Promise<ResultadoCrearPedido> {
  // Primero devolvemos el stock de pedidos vencidos (transacción aparte para evitar bloqueos cruzados)
  try {
    await liberarPedidosExpirados();
  } catch (e) {
    console.error("No se pudo liberar pedidos vencidos", e);
  }

  try {
    return await db.$transaction(
      async (tx): Promise<ResultadoCrearPedido> => {
        // --- 1. Configuración de la tienda
        const filasConfig = await tx.configuracion.findMany({
          where: { clave: { in: ["horas_expiracion_pedido", "costo_envio_local_cajamarca"] } },
        });
        const config = Object.fromEntries(filasConfig.map((c) => [c.clave, c.valor]));
        const horasCfg = Number(config.horas_expiracion_pedido);
        const horas = Number.isFinite(horasCfg) && horasCfg > 0 && horasCfg <= 72 ? horasCfg : 4;
        const envioLocalC = Math.max(0, aCentimos(config.costo_envio_local_cajamarca ?? 0));

        // --- 2. Unir líneas repetidas y cargar presentaciones válidas
        const cantidades = new Map<number, number>();
        for (const it of datos.items) {
          cantidades.set(it.presentacionId, Math.min(MAX_CANTIDAD, (cantidades.get(it.presentacionId) ?? 0) + it.cantidad));
        }
        const ids = [...cantidades.keys()];

        const presentaciones = await tx.presentacion.findMany({
          where: { id: { in: ids }, activa: true, producto: { activo: true } },
          select: {
            id: true,
            tipo: true,
            ml: true,
            nombre: true,
            sku: true,
            precio: true,
            productoId: true,
            producto: { select: { nombre: true } },
          },
        });
        if (presentaciones.length !== ids.length) {
          return {
            ok: false,
            motivo: "NO_DISPONIBLE",
            mensaje: "Algún producto de tu carrito ya no está disponible. Revisa tu carrito.",
          };
        }
        const porId = new Map(presentaciones.map((p) => [p.id, p]));

        // --- 3. Bloquear los lotes de esos productos y reservar stock
        const productoIds = [...new Set(presentaciones.map((p) => p.productoId))];
        const filas = await tx.$queryRaw<FilaLote[]>(Prisma.sql`
          SELECT id, productoId, mlPorFrasco, unidadesSelladas, unidadesReservadas,
                 mlAbierto, mlReservado, fechaIngreso
          FROM lotes
          WHERE activo = 1 AND productoId IN (${Prisma.join(productoIds)})
          ORDER BY id ASC
          FOR UPDATE
        `);

        // El más antiguo primero (FIFO)
        const lotes: LoteStockDB[] = [...filas]
          .sort((a, b) => new Date(a.fechaIngreso).getTime() - new Date(b.fechaIngreso).getTime() || a.id - b.id)
          .map((f) => ({
            id: Number(f.id),
            productoId: Number(f.productoId),
            mlPorFrasco: Number(f.mlPorFrasco),
            unidadesSelladas: Number(f.unidadesSelladas),
            unidadesReservadas: Number(f.unidadesReservadas),
            mlAbierto: Number(f.mlAbierto),
            mlReservado: Number(f.mlReservado),
          }));

        const solicitudes: SolicitudItem[] = ids.map((id) => {
          const p = porId.get(id)!;
          return { presentacionId: id, productoId: p.productoId, tipo: p.tipo, ml: p.ml, cantidad: cantidades.get(id)! };
        });

        const plan = planificarReserva(lotes, solicitudes);
        if (!plan.ok) {
          const nombres = plan.agotados
            .map((id) => porId.get(id))
            .filter((p): p is NonNullable<typeof p> => Boolean(p))
            .map((p) => `${p.producto.nombre} (${p.nombre})`)
            .join(", ");
          return {
            ok: false,
            motivo: "AGOTADO",
            mensaje: `No hay stock suficiente de: ${nombres}. Ajusta la cantidad o quita el producto.`,
          };
        }

        // --- 4. Montos (siempre calculados aquí)
        const filasItem = plan.asignaciones.map((a) => {
          const p = porId.get(a.presentacionId)!;
          const unitC = aCentimos(p.precio);
          return {
            presentacionId: a.presentacionId,
            loteId: a.loteId,
            nombreProducto: p.producto.nombre,
            nombrePresentacion: p.nombre,
            sku: p.sku,
            precioUnitario: aMonto(unitC),
            cantidad: a.cantidad,
            subtotal: aMonto(unitC * a.cantidad),
            subtotalC: unitC * a.cantidad,
          };
        });
        const subtotalC = filasItem.reduce((acc, f) => acc + f.subtotalC, 0);
        const envioC = datos.tipoEntrega === "ENTREGA_LOCAL_CAJAMARCA" ? envioLocalC : 0; // nacional: por cobrar
        const totalC = subtotalC + envioC;

        // --- 5. Cliente (por teléfono)
        let cliente = await tx.cliente.findFirst({ where: { telefono: datos.telefono }, select: { id: true } });
        if (cliente) {
          await tx.cliente.update({ where: { id: cliente.id }, data: { nombre: datos.nombre } });
        } else {
          cliente = await tx.cliente.create({
            data: { nombre: datos.nombre, telefono: datos.telefono },
            select: { id: true },
          });
        }

        // --- 6. Código único
        let codigo = "";
        for (let i = 0; i < 5 && !codigo; i++) {
          const candidato = generarCodigo();
          const existe = await tx.pedido.findUnique({ where: { codigo: candidato }, select: { id: true } });
          if (!existe) codigo = candidato;
        }
        if (!codigo) throw new Error("No se pudo generar un código de pedido único");

        // --- 7. Pedido + líneas + pago pendiente + historial
        const entrega =
          datos.tipoEntrega === "ENTREGA_LOCAL_CAJAMARCA"
            ? {
                tipoEntrega: "ENTREGA_LOCAL_CAJAMARCA" as const,
                direccion: datos.direccion,
                referencia: datos.referencia || null,
                ciudad: "Cajamarca",
                departamento: "Cajamarca",
                clienteDni: null,
                agencia: null,
              }
            : {
                tipoEntrega: "ENVIO_NACIONAL" as const,
                direccion: datos.direccion || null, // sucursal de la agencia (opcional)
                referencia: null,
                ciudad: datos.ciudad,
                departamento: datos.departamento,
                clienteDni: datos.dni,
                agencia: datos.agencia,
              };

        const expiraEn = new Date(Date.now() + horas * 60 * 60 * 1000);

        const pedido = await tx.pedido.create({
          data: {
            codigo,
            clienteId: cliente.id,
            estado: "PENDIENTE",
            clienteNombre: datos.nombre,
            clienteTelefono: datos.telefono,
            ...entrega,
            notaCliente: datos.nota || null,
            subtotal: aMonto(subtotalC),
            costoEnvio: aMonto(envioC),
            total: aMonto(totalC),
            expiraEn,
            items: {
              createMany: {
                data: filasItem.map((f) => ({
                  presentacionId: f.presentacionId,
                  loteId: f.loteId,
                  nombreProducto: f.nombreProducto,
                  nombrePresentacion: f.nombrePresentacion,
                  sku: f.sku,
                  precioUnitario: f.precioUnitario,
                  cantidad: f.cantidad,
                  subtotal: f.subtotal,
                })),
              },
            },
            pagos: { create: { metodo: "YAPE", estado: "PENDIENTE", monto: aMonto(totalC) } },
            eventos: { create: { estadoAnterior: null, estadoNuevo: "PENDIENTE", nota: "Pedido creado desde la tienda" } },
          },
          select: { id: true },
        });

        // --- 8. Guardar la reserva en los lotes y dejar el rastro en el inventario
        for (const c of cambiosPorLote(lotes, plan.lotes)) {
          await tx.lote.update({
            where: { id: c.loteId },
            data: {
              unidadesSelladas: { increment: c.unidadesSelladas },
              unidadesReservadas: { increment: c.unidadesReservadas },
              mlAbierto: { increment: c.mlAbierto },
              mlReservado: { increment: c.mlReservado },
            },
          });
        }

        const mlPorFrasco = new Map(lotes.map((l) => [l.id, l.mlPorFrasco]));
        const movimientos: Prisma.MovimientoInventarioCreateManyInput[] = [];
        for (const a of plan.asignaciones) {
          if (a.aperturas > 0) {
            movimientos.push({
              loteId: a.loteId,
              tipo: "APERTURA_FRASCO",
              unidades: -a.aperturas,
              ml: a.aperturas * (mlPorFrasco.get(a.loteId) ?? 0),
              motivo: "Frasco abierto para decants",
              pedidoId: pedido.id,
            });
          }
          movimientos.push({
            loteId: a.loteId,
            tipo: "RESERVA",
            unidades: -a.unidades,
            ml: -a.ml,
            motivo: `Pedido ${codigo}`,
            pedidoId: pedido.id,
          });
        }
        await tx.movimientoInventario.createMany({ data: movimientos });

        return { ok: true, codigo };
      },
      { maxWait: 5000, timeout: 15000 },
    );
  } catch (e) {
    console.error("crearPedido falló", e);
    return { ok: false, motivo: "ERROR", mensaje: "No pudimos registrar tu pedido. Inténtalo de nuevo en unos segundos." };
  }
}