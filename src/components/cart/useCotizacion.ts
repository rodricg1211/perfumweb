"use client";

import { useEffect, useState } from "react";
import { cotizarCarritoAction } from "@/app/actions/carrito";
import type { Cotizacion } from "@/server/carrito";
import type { LineaCarrito } from "@/lib/cart";

type Estado = { cargando: true; datos: null; error: false } | { cargando: false; datos: Cotizacion | null; error: boolean };

/**
 * Pide al servidor precios y stock actuales del carrito.
 * Se vuelve a pedir cuando cambia el contenido (no mientras se escribe en un formulario).
 */
export function useCotizacion(items: LineaCarrito[]): Estado {
  const clave = JSON.stringify(items);
  const [estado, setEstado] = useState<{ clave: string; datos: Cotizacion | null; error: boolean } | null>(null);

  useEffect(() => {
    if (items.length === 0) return;
    let cancelado = false;
    cotizarCarritoAction(items)
      .then((datos) => !cancelado && setEstado({ clave, datos, error: false }))
      .catch(() => !cancelado && setEstado({ clave, datos: null, error: true }));
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  if (items.length === 0) return { cargando: false, datos: { lineas: [], subtotal: 0, faltantes: [] }, error: false };
  if (!estado || estado.clave !== clave) return { cargando: true, datos: null, error: false };
  return { cargando: false, datos: estado.datos, error: estado.error };
}