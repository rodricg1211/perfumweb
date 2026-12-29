/**
 * Cotización del carrito: toma { presentacionId, cantidad } del navegador y
 * devuelve nombres, precios y disponibilidad ACTUALES desde la base de datos.
 * No usa caché: el carrito siempre debe mostrar precios y stock al día.
 */
import { db } from "@/lib/db";
import { normalizar } from "@/lib/cart";
import { hayStockCantidad, maxUnidades } from "@/lib/stock";

export interface LineaCotizada {
  presentacionId: number;
  cantidad: number;
  slug: string;
  nombreProducto: string;
  marca: string;
  nombrePresentacion: string;
  precioUnitario: number;
  subtotal: number;
  disponible: boolean; // ¿alcanza el stock para esta cantidad?
  maxUnidades: number; // máximo que se puede pedir hoy
  imagen: { url: string; alt: string } | null;
}

export interface Cotizacion {
  lineas: LineaCotizada[];
  subtotal: number;
  faltantes: number[]; // ids que ya no existen o fueron desactivados
}

const redondear = (n: number) => Math.round(n * 100) / 100;

export async function cotizar(entrada: unknown): Promise<Cotizacion> {
  const items = normalizar(entrada);
  if (items.length === 0) return { lineas: [], subtotal: 0, faltantes: [] };

  const filas = await db.presentacion.findMany({
    where: { id: { in: items.map((i) => i.presentacionId) }, activa: true, producto: { activo: true } },
    select: {
      id: true,
      tipo: true,
      ml: true,
      nombre: true,
      precio: true,
      producto: {
        select: {
          slug: true,
          nombre: true,
          marca: { select: { nombre: true } },
          imagenes: { orderBy: [{ principal: "desc" }, { orden: "asc" }], take: 1 },
          lotes: {
            where: { activo: true },
            select: { mlPorFrasco: true, unidadesSelladas: true, unidadesReservadas: true, mlAbierto: true, mlReservado: true },
          },
        },
      },
    },
  });
  const porId = new Map(filas.map((f) => [f.id, f]));

  const lineas: LineaCotizada[] = [];
  const faltantes: number[] = [];

  for (const it of items) {
    const f = porId.get(it.presentacionId);
    if (!f) {
      faltantes.push(it.presentacionId);
      continue;
    }
    const precio = Number(f.precio);
    const img = f.producto.imagenes[0];
    lineas.push({
      presentacionId: f.id,
      cantidad: it.cantidad,
      slug: f.producto.slug,
      nombreProducto: f.producto.nombre,
      marca: f.producto.marca.nombre,
      nombrePresentacion: f.nombre,
      precioUnitario: precio,
      subtotal: redondear(precio * it.cantidad),
      disponible: hayStockCantidad(f.tipo, f.ml, it.cantidad, f.producto.lotes),
      maxUnidades: maxUnidades(f.tipo, f.ml, f.producto.lotes),
      imagen: img ? { url: img.url, alt: img.alt } : null,
    });
  }

  return { lineas, subtotal: redondear(lineas.reduce((a, l) => a + l.subtotal, 0)), faltantes };
}